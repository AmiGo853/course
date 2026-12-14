"""Приёмочные сценарии на настоящем PostgreSQL в отдельной временной схеме."""

import os
import unittest
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from uuid import uuid4

from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url


class StayScenarios(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.schema = "qa_" + uuid4().hex
        original = os.environ["DATABASE_URL"]
        cls.admin = create_engine(original)
        with cls.admin.begin() as conn:
            conn.execute(text(f'CREATE SCHEMA "{cls.schema}"'))
        cls.addClassCleanup(cls.cleanup_database)
        url = make_url(original).update_query_dict(
            {"options": "-csearch_path=" + cls.schema}
        )
        os.environ["DATABASE_URL"] = url.render_as_string(hide_password=False)
        cls.addClassCleanup(os.environ.__setitem__, "DATABASE_URL", original)
        from app.main import app
        from app.seed import seed

        command.upgrade(Config("alembic.ini"), "head")
        seed()
        cls.client = TestClient(app)
        cls.addClassCleanup(cls.client.close)

    @classmethod
    def cleanup_database(cls):
        from app.db import engine

        engine.dispose()
        with cls.admin.begin() as conn:
            conn.execute(text(f'DROP SCHEMA "{cls.schema}" CASCADE'))
        cls.admin.dispose()

    def test_house_filter(self):
        response = self.client.get("/api/listings", params={"kind": "Дом"})
        self.assertEqual(response.status_code, 200)
        self.assertCountEqual(
            [item["city"] for item in response.json()], ["Архыз", "Сортавала", "Сочи"]
        )

    def test_guest_and_host_journey(self):
        c = self.client

        def headers(token):
            return {"Authorization": "Bearer " + token}

        def login(email, password):
            r = c.post("/api/auth/login", json={"email": email, "password": password})
            self.assertEqual(r.status_code, 200)
            return headers(r.json()["access_token"])

        self.assertEqual(c.get("/api/me").status_code, 401)
        self.assertEqual(c.get("/api/me", headers=headers("invalid")).status_code, 401)
        data = {
            "name": "Тестовый гость",
            "email": "test@example.com",
            "password": "TestPassword123",
        }
        self.assertEqual(c.post("/api/auth/register", json=data).status_code, 201)
        self.assertEqual(c.post("/api/auth/register", json=data).status_code, 409)
        guest = login(data["email"], data["password"])
        demo = login("guest@example.com", "GostimDemo2026")
        self.assertEqual(
            c.patch(
                "/api/me", headers=guest, json={"name": "Гость", "bio": "О себе"}
            ).status_code,
            200,
        )
        self.assertEqual(c.get("/api/me", headers=guest).json()["bio"], "О себе")

        payload = {
            "title": "Дом на холме",
            "city": "Тула",
            "address": "Садовая, 7",
            "kind": "Дом",
            "price": 3300,
            "capacity": 3,
            "amenities": ["Wi-Fi", "Кухня"],
            "image": "cabin",
            "description": "Отдельный дом рядом с парком.",
        }
        r = c.post("/api/listings", headers=demo, json=payload)
        self.assertEqual(r.status_code, 201)
        key = r.json()["id"]
        path = f"/api/listings/{key}"
        self.assertEqual(c.get(path).json()["city"], "Тула")
        self.assertEqual(c.put(path, headers=guest, json=payload).status_code, 403)
        self.assertEqual(c.delete(path, headers=guest).status_code, 403)
        self.assertEqual(
            c.put(path, headers=demo, json={**payload, "price": 3400}).json()["price"],
            3400,
        )
        query = {
            "q": "тула",
            "kind": "Дом",
            "min_price": 3000,
            "max_price": 3500,
            "guests": 2,
            "amenities": ["Wi-Fi", "Кухня"],
        }
        self.assertEqual(
            [x["id"] for x in c.get("/api/listings", params=query).json()], [key]
        )
        self.assertEqual(
            c.get("/api/listings", params={**query, "guests": 5}).json(), []
        )
        fav = f"/api/me/favorites/{key}"
        self.assertEqual(c.put(fav, headers=guest).status_code, 204)
        self.assertEqual(c.put(fav, headers=guest).status_code, 204)
        self.assertEqual(c.get("/api/me/favorites", headers=guest).json()[0]["id"], key)
        self.assertEqual(c.delete(fav, headers=guest).status_code, 204)

        arrival = date.today() + timedelta(days=10)
        departure = arrival + timedelta(days=2)
        dates = {"arrival": str(arrival), "departure": str(departure), "guests": 2}

        def reserve(_):
            return c.post(path + "/bookings", headers=guest, json=dates)

        with ThreadPoolExecutor(2) as pool:
            attempts = list(pool.map(reserve, range(2)))
        self.assertEqual(sorted(r.status_code for r in attempts), [201, 409])
        booking = next(r.json() for r in attempts if r.status_code == 201)
        self.assertEqual(booking["total"], 6800)
        self.assertEqual(c.delete(path, headers=demo).status_code, 409)
        self.assertEqual(c.get("/api/listings", params={**query, **dates}).json(), [])
        adjacent = {
            **query,
            "arrival": str(departure),
            "departure": str(departure + timedelta(days=1)),
        }
        self.assertEqual(c.get("/api/listings", params=adjacent).json()[0]["id"], key)
        cancel = f"/api/bookings/{booking['id']}/cancel"
        self.assertEqual(c.post(cancel, headers=demo).status_code, 403)
        self.assertEqual(c.post(cancel, headers=guest).json()["status"], "Отменено")
        self.assertEqual(
            c.get("/api/listings", params={**query, **dates}).json()[0]["id"], key
        )
        self.assertEqual(c.delete(path, headers=demo).status_code, 204)
        self.assertEqual(c.get(path).status_code, 404)
        self.assertTrue(c.get("/api/me/bookings", headers=guest).json()[0]["archived"])

        stayed = c.get("/api/me/bookings", headers=demo).json()[0]["listing_id"]
        reviews = f"/api/listings/{stayed}/reviews"
        body = {"rating": 5, "text": "Уютный дом у леса"}
        self.assertEqual(c.post(reviews, headers=guest, json=body).status_code, 403)
        r = c.post(reviews, headers=demo, json=body)
        self.assertEqual(r.status_code, 201)
        review = "/api/reviews/" + str(r.json()["id"])
        self.assertEqual(c.post(reviews, headers=demo, json=body).status_code, 409)
        self.assertEqual(c.put(review, headers=guest, json=body).status_code, 403)
        self.assertEqual(c.delete(review, headers=guest).status_code, 403)
        self.assertEqual(
            c.put(review, headers=demo, json={**body, "rating": 4}).json()["rating"], 4
        )
        self.assertEqual(c.get(review).json()["rating"], 4)
        self.assertEqual(c.delete(review, headers=demo).status_code, 204)
        self.assertEqual(c.get(review).status_code, 404)
