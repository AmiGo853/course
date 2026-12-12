from datetime import date
from fastapi import APIRouter, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload
from .auth import DB, Member
from .catalog import active_listing, overlap, require_owner
from .models import Booking, Review
from .schemas import Dates, ReviewInput

router = APIRouter(prefix="/api")


def booking_view(b: Booking) -> dict:
    item = b.listing
    status = (
        "Отменено"
        if b.cancelled
        else "Завершено"
        if b.departure <= date.today()
        else "Подтверждено"
    )
    return {
        "id": b.id,
        "listing_id": item.id,
        "title": item.title,
        "image": item.image,
        "city": item.city,
        "archived": item.archived,
        "arrival": b.arrival,
        "departure": b.departure,
        "guests": b.guests,
        "total": b.total,
        "status": status,
        "can_cancel": not b.cancelled and b.arrival >= date.today(),
    }


@router.post("/listings/{key}/bookings", status_code=201)
def book(key: int, data: Dates, db: DB, user: Member) -> dict:
    item = active_listing(db, key, lock=True)
    if item.owner_id == user.id:
        raise HTTPException(422, "Нельзя забронировать своё жильё")
    if data.guests > item.capacity:
        raise HTTPException(422, "Превышено число гостей")
    if db.scalar(
        select(Booking.id)
        .where(Booking.listing_id == key, *overlap(data.arrival, data.departure))
        .limit(1)
    ):
        raise HTTPException(409, "На эти даты жильё уже забронировано")
    booking = Booking(
        **data.model_dump(),
        listing_id=key,
        user_id=user.id,
        total=(data.departure - data.arrival).days * item.price,
    )
    db.add(booking)
    db.commit()
    return booking_view(booking)


@router.get("/me/bookings")
def history(db: DB, user: Member) -> list[dict]:
    rows = db.scalars(
        select(Booking)
        .where(Booking.user_id == user.id)
        .options(joinedload(Booking.listing))
        .order_by(Booking.arrival.desc(), Booking.id.desc())
    )
    return [booking_view(b) for b in rows]


def my_booking(key: int, db: Session, uid: int) -> Booking:
    b = db.get(Booking, key)
    if not b:
        raise HTTPException(404, "Бронирование не найдено")
    require_owner(b.user_id, uid)
    return b


@router.get("/bookings/{key}")
def get_booking(key: int, db: DB, user: Member) -> dict:
    return booking_view(my_booking(key, db, user.id))


@router.post("/bookings/{key}/cancel")
def cancel(key: int, db: DB, user: Member) -> dict:
    b = my_booking(key, db, user.id)
    if b.arrival < date.today() and not b.cancelled:
        raise HTTPException(409, "Отмена доступна до начала проживания")
    b.cancelled = True
    db.commit()
    return booking_view(b)


def review_view(r: Review) -> dict:
    return {
        "id": r.id,
        "listing_id": r.listing_id,
        "user_id": r.user_id,
        "author": r.author.name,
        "created": r.created,
        "rating": r.rating,
        "text": r.text,
    }


@router.get("/listings/{key}/reviews")
def reviews(key: int, db: DB) -> list[dict]:
    active_listing(db, key)
    rows = db.scalars(
        select(Review)
        .where(Review.listing_id == key)
        .options(joinedload(Review.author))
        .order_by(Review.id.desc())
    )
    return [review_view(r) for r in rows]


def get_review(key: int, db: Session) -> Review:
    r = db.get(Review, key)
    if not r:
        raise HTTPException(404, "Отзыв не найден")
    return r


@router.get("/reviews/{key}")
def read_review(key: int, db: DB) -> dict:
    return review_view(get_review(key, db))


@router.post("/listings/{key}/reviews", status_code=201)
def create_review(key: int, data: ReviewInput, db: DB, user: Member) -> dict:
    active_listing(db, key)
    stayed = db.scalar(
        select(Booking.id)
        .where(
            Booking.user_id == user.id,
            Booking.listing_id == key,
            Booking.cancelled.is_(False),
            Booking.departure <= date.today(),
        )
        .limit(1)
    )
    if not stayed:
        raise HTTPException(403, "Оставить отзыв можно после завершённой поездки")
    r = Review(**data.model_dump(), listing_id=key, user_id=user.id)
    db.add(r)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Ваш отзыв уже опубликован")
    return review_view(r)


@router.put("/reviews/{key}")
def update_review(key: int, data: ReviewInput, db: DB, user: Member) -> dict:
    r = get_review(key, db)
    require_owner(r.user_id, user.id)
    r.rating, r.text = data.rating, data.text
    db.commit()
    return review_view(r)


@router.delete("/reviews/{key}", status_code=204)
def delete_review(key: int, db: DB, user: Member):
    r = get_review(key, db)
    require_owner(r.user_id, user.id)
    db.delete(r)
    db.commit()
