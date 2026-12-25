import io
import uuid

from fastapi.testclient import TestClient

from app.main import app


def _client() -> TestClient:
    return TestClient(app)


def _csrf_headers(client: TestClient) -> dict[str, str]:
    csrf = client.cookies.get("csrf_token")
    return {"X-CSRF-Token": csrf} if csrf else {}


def test_health_and_protected_routes_require_auth():
    with _client() as c:
        health = c.get("/api/health")
        assert health.status_code == 200
        assert health.json()["database"] == "connected"

        for path in [
            "/api/auth/me",
            "/api/dashboard",
            "/api/folders?workspace=academics",
            "/api/documents",
            "/api/notes",
            "/api/favourites",
            "/api/trash",
        ]:
            resp = c.get(path)
            assert resp.status_code == 401, f"Expected 401 for {path}, got {resp.status_code}"


def test_full_end_to_end_workflows_and_isolation():
    suffix = uuid.uuid4().hex[:8]
    email_a = f"alice_{suffix}@example.com"
    email_b = f"bob_{suffix}@example.com"
    pw = "StrongPass123"

    with _client() as client_a, _client() as client_b:
        # 1. Register User A
        reg_a = client_a.post(
            "/api/auth/register",
            json={
                "full_name": "Alice Learner",
                "email": email_a,
                "password": pw,
                "confirm_password": pw,
            },
        )
        assert reg_a.status_code == 201, reg_a.text
        assert reg_a.json()["user"]["email"] == email_a

        # 2. Duplicate email rejection
        dup = client_a.post(
            "/api/auth/register",
            json={
                "full_name": "Alice Clone",
                "email": email_a,
                "password": pw,
                "confirm_password": pw,
            },
        )
        assert dup.status_code == 409

        # 3. Register User B
        reg_b = client_b.post(
            "/api/auth/register",
            json={
                "full_name": "Bob Coder",
                "email": email_b,
                "password": pw,
                "confirm_password": pw,
            },
        )
        assert reg_b.status_code == 201

        # 4. Logout & Invalid Login & Valid Login
        client_a.post("/api/auth/logout", headers=_csrf_headers(client_a))
        assert client_a.get("/api/auth/me").status_code == 401

        bad_login = client_a.post(
            "/api/auth/login",
            json={"email": email_a, "password": "WrongPassword1", "remember_me": False},
        )
        assert bad_login.status_code == 401

        ok_login = client_a.post(
            "/api/auth/login",
            json={"email": email_a, "password": pw, "remember_me": True},
        )
        assert ok_login.status_code == 200

        # 5. Folder CRUD, Nested Subfolders & Circular Move Prevention
        f_parent = client_a.post(
            "/api/folders",
            headers=_csrf_headers(client_a),
            json={"name": f"Research_{suffix}", "workspace": "academics", "color": "violet"},
        )
        assert f_parent.status_code == 201
        parent_id = f_parent.json()["id"]

        f_child = client_a.post(
            "/api/folders",
            headers=_csrf_headers(client_a),
            json={
                "name": "Papers",
                "workspace": "academics",
                "parent_folder_id": parent_id,
                "color": "blue",
            },
        )
        assert f_child.status_code == 201
        child_id = f_child.json()["id"]

        # Cannot move parent into child
        circ = client_a.post(
            f"/api/folders/{parent_id}/move",
            headers=_csrf_headers(client_a),
            json={"target_parent_id": child_id},
        )
        assert circ.status_code == 400

        # Rename child
        renamed = client_a.patch(
            f"/api/folders/{child_id}",
            headers=_csrf_headers(client_a),
            json={"name": "IEEE Papers"},
        )
        assert renamed.status_code == 200
        assert renamed.json()["name"] == "IEEE Papers"

        # Breadcrumbs check
        crumbs = client_a.get(f"/api/folders/{child_id}/breadcrumbs")
        assert crumbs.status_code == 200
        assert [c["name"] for c in crumbs.json()] == [f"Research_{suffix}", "IEEE Papers"]

        # 6. Document Upload (multi-file), Validation, Preview, Download, Persistence
        pdf_bytes = b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF"
        txt_bytes = b"Dynamic Programming Cheat Sheet\n1. Knapsack\n2. LIS"

        upload_resp = client_a.post(
            "/api/documents/upload",
            headers=_csrf_headers(client_a),
            data={"workspace": "academics", "folder_id": str(child_id), "description": "Lecture bundle"},
            files=[
                ("files", ("syllabus.pdf", io.BytesIO(pdf_bytes), "application/pdf")),
                ("files", ("notes.txt", io.BytesIO(txt_bytes), "text/plain")),
            ],
        )
        assert upload_resp.status_code == 201, upload_resp.text
        docs = upload_resp.json()
        assert len(docs) == 2
        doc_id = docs[0]["id"]

        # Reject disallowed executable upload
        bad_upload = client_a.post(
            "/api/documents/upload",
            headers=_csrf_headers(client_a),
            data={"workspace": "academics"},
            files=[("files", ("malware.exe", io.BytesIO(b"MZ"), "application/octet-stream"))],
        )
        assert bad_upload.status_code == 400

        # Preview & Download
        prev = client_a.get(f"/api/documents/{doc_id}/preview")
        assert prev.status_code == 200
        assert prev.content.startswith(b"%PDF")

        dl = client_a.get(f"/api/documents/{doc_id}/download")
        assert dl.status_code == 200
        assert "attachment" in dl.headers.get("content-disposition", "").lower()

        # 7. Notes Creation & Autosave Update (no duplicate rows)
        note_resp = client_a.post(
            "/api/notes",
            headers=_csrf_headers(client_a),
            json={
                "title": "Graph Algorithms",
                "workspace": "placement",
                "content_html": "<p>BFS and DFS basics</p>",
            },
        )
        assert note_resp.status_code == 201
        note_id = note_resp.json()["id"]

        autosave = client_a.patch(
            f"/api/notes/{note_id}",
            headers=_csrf_headers(client_a),
            json={
                "title": "Graph Algorithms Updated",
                "content_html": "<h1>Graph Algorithms</h1><p>Dijkstra and Bellman-Ford</p>",
            },
        )
        assert autosave.status_code == 200
        assert "Dijkstra" in autosave.json()["content_text"]

        # Verify only 1 note with that title exists
        notes_list = client_a.get("/api/notes?workspace=placement").json()
        assert len([n for n in notes_list if n["id"] == note_id]) == 1

        # 8. Global Search
        sr = client_a.get("/api/search?q=Dijkstra")
        assert sr.status_code == 200
        assert any(r["item_type"] == "note" and r["item_id"] == note_id for r in sr.json())

        # 9. Favourites Toggle
        fav = client_a.post(
            "/api/favourites/toggle",
            headers=_csrf_headers(client_a),
            json={"item_type": "document", "item_id": doc_id},
        )
        assert fav.status_code == 200
        assert fav.json()["is_starred"] is True
        assert any(f["item_id"] == doc_id for f in client_a.get("/api/favourites").json())

        # 10. Strict User Data Isolation (User B cannot access User A's folder, doc, or note!)
        assert client_b.get(f"/api/folders/{parent_id}").status_code == 404
        assert client_b.get(f"/api/documents/{doc_id}").status_code == 404
        assert client_b.get(f"/api/documents/{doc_id}/preview").status_code == 404
        assert client_b.get(f"/api/documents/{doc_id}/download").status_code == 404
        assert client_b.get(f"/api/notes/{note_id}").status_code == 404
        assert client_b.patch(
            f"/api/notes/{note_id}",
            headers=_csrf_headers(client_b),
            json={"title": "Hacked"},
        ).status_code == 404

        # 11. Trash & Restore & Permanent Delete
        del_doc = client_a.delete(
            f"/api/documents/{doc_id}", headers=_csrf_headers(client_a)
        )
        assert del_doc.status_code == 200
        trash_items = client_a.get("/api/trash").json()
        doc_trash = next(t for t in trash_items if t["item_type"] == "document" and t["item_id"] == doc_id)

        restored = client_a.post(
            f"/api/trash/{doc_trash['id']}/restore", headers=_csrf_headers(client_a)
        )
        assert restored.status_code == 200
        assert client_a.get(f"/api/documents/{doc_id}").status_code == 200

        # Soft delete parent folder -> permanently delete
        client_a.delete(f"/api/folders/{parent_id}", headers=_csrf_headers(client_a))
        trash_items = client_a.get("/api/trash").json()
        folder_trash = next(t for t in trash_items if t["item_type"] == "folder" and t["item_id"] == parent_id)
        perm = client_a.delete(
            f"/api/trash/{folder_trash['id']}", headers=_csrf_headers(client_a)
        )
        assert perm.status_code == 200
        assert client_a.get(f"/api/folders/{parent_id}").status_code == 404

        # 12. Forgot & Reset Password + Token Invalidation
        fp = client_a.post("/api/auth/forgot-password", json={"email": email_a})
        assert fp.status_code == 200
        reset_token = fp.json()["reset_token"]
        assert reset_token

        new_pw = "NewStrongPass456"
        rp = client_a.post(
            "/api/auth/reset-password",
            json={
                "token": reset_token,
                "new_password": new_pw,
                "confirm_password": new_pw,
            },
        )
        assert rp.status_code == 200

        # Token cannot be reused
        reuse = client_a.post(
            "/api/auth/reset-password",
            json={
                "token": reset_token,
                "new_password": new_pw,
                "confirm_password": new_pw,
            },
        )
        assert reuse.status_code == 400

        # Login works with new password
        relogin = client_a.post(
            "/api/auth/login",
            json={"email": email_a, "password": new_pw, "remember_me": False},
        )
        assert relogin.status_code == 200
