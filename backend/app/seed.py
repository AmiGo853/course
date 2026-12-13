from datetime import date, timedelta
import secrets
from sqlalchemy import select, text
from .auth import hasher
from .db import SessionLocal
from .models import Booking, Listing, Review, User

SAMPLES = [
    (
        "Домик у лесной тропы",
        "Архыз",
        "Лесная улица, 8",
        "Домик",
        5800,
        4,
        "chalet",
        ["Wi-Fi", "Кухня", "Камин", "Парковка"],
        "Деревянный домик у опушки. В гостиной можно разжечь камин, а с крыльца начинается тропа для утренних прогулок.",
    ),
    (
        "Светлая квартира в центре",
        "Санкт-Петербург",
        "Литейный проспект, 32",
        "Квартира",
        4200,
        3,
        "loft",
        ["Wi-Fi", "Кухня", "Балкон"],
        "Просторная гостиная с большими окнами и отдельная спальня. До набережной и небольших кофеен можно дойти пешком.",
    ),
    (
        "Дом с видом на озеро",
        "Сортавала",
        "Ладожская улица, 14",
        "Дом",
        7200,
        6,
        "cabin",
        ["Wi-Fi", "Кухня", "Парковка"],
        "Уединённый дом для семейной поездки. На кухне есть всё для завтрака, а вечером можно посидеть на веранде.",
    ),
    (
        "Студия у Старого Арбата",
        "Москва",
        "Плотников переулок, 12",
        "Студия",
        3900,
        2,
        "studio",
        ["Wi-Fi", "Кухня", "Кондиционер"],
        "Компактная студия с обеденной зоной и рабочим местом. Окна выходят во двор, рядом пешеходные улицы.",
    ),
    (
        "Вилла с солнечной террасой",
        "Сочи",
        "Виноградная улица, 19",
        "Дом",
        8900,
        6,
        "villa",
        ["Wi-Fi", "Кухня", "Парковка", "Кондиционер"],
        "Отдельный дом с террасой для неспешных завтраков. Подойдёт для отдыха всей семьёй или компанией друзей.",
    ),
    (
        "Квартира у Кремля",
        "Казань",
        "Кремлёвская улица, 17",
        "Квартира",
        3600,
        4,
        "flat",
        ["Wi-Fi", "Кухня", "Кондиционер"],
        "Светлая квартира с отдельной спальней. Удобная отправная точка для прогулок по историческому центру.",
    ),
    (
        "Тихая студия у парка",
        "Калининград",
        "Парковая улица, 7",
        "Студия",
        3100,
        2,
        "room",
        ["Wi-Fi", "Кухня", "Балкон"],
        "Небольшая студия рядом с парком. Есть двуспальная кровать и балкон с креслом для чтения.",
    ),
]


def seed():
    with SessionLocal.begin() as db:
        db.execute(text("SELECT pg_advisory_xact_lock(931487)"))
        if db.scalar(select(User.id).limit(1)):
            return
        demo = User(
            name="Алексей",
            email="guest@example.com",
            password_hash=hasher.hash("GostimDemo2026"),
        )
        host = User(
            name="Анна",
            email="host@example.com",
            password_hash=hasher.hash(secrets.token_urlsafe(32)),
        )
        guest = User(
            name="Мария",
            email="maria@example.com",
            password_hash=hasher.hash(secrets.token_urlsafe(32)),
        )
        db.add_all([demo, host, guest])
        db.flush()
        for i, (
            title,
            city,
            address,
            kind,
            price,
            capacity,
            image,
            amenities,
            description,
        ) in enumerate(SAMPLES):
            item = Listing(
                owner_id=(demo if i == 6 else host).id,
                title=title,
                city=city,
                address=address,
                kind=kind,
                price=price,
                capacity=capacity,
                image=image,
                amenities=amenities,
                description=description,
            )
            db.add(item)
            db.flush()
            departure = date.today() - timedelta(days=8 + i)
            db.add(
                Booking(
                    listing_id=item.id,
                    user_id=guest.id,
                    arrival=departure - timedelta(days=2),
                    departure=departure,
                    guests=2,
                    total=2 * price,
                )
            )
            comments = [
                "Тихое место, а вечером особенно уютно у камина.",
                "Понравились большие окна и расположение.",
                "Провели выходные на веранде. Места хватило всей семье.",
                "Удобно гулять по центру пешком.",
                "Очень светлая терраса, завтракали там каждый день.",
                "Хорошее расположение и удобная кухня.",
                "Хозяйка быстро ответила на все вопросы.",
            ]
            db.add(
                Review(
                    listing_id=item.id,
                    user_id=guest.id,
                    rating=4 if i == 3 else 5,
                    text=comments[i],
                    created=departure,
                )
            )
            if i == 0:
                db.add(
                    Booking(
                        listing_id=item.id,
                        user_id=demo.id,
                        arrival=departure - timedelta(days=7),
                        departure=departure - timedelta(days=4),
                        guests=2,
                        total=3 * price,
                    )
                )


if __name__ == "__main__":
    seed()
