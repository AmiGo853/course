import React, { useEffect, useState } from 'react'
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom'
import { Check, MapPin, Star, UsersRound, House } from 'lucide-react'
import { api } from './api'
import { useSession } from './state'
import {
  Back,
  day,
  Feedback,
  Field,
  HeartButton,
  imageUrl,
  money,
  nights,
  prettyDate,
  Problem,
  useData,
} from './shared'

function Reservation({ item }) {
  const { user } = useSession(),
    nav = useNavigate(),
    loc = useLocation(),
    [p] = useSearchParams()
  const [arrival, setA] = useState(p.get('arrival') || ''),
    [departure, setD] = useState(p.get('departure') || '')
  const [guests, setG] = useState(
    Math.min(item.capacity, Number(p.get('guests')) || 1),
  )
  const [error, setErr] = useState(''),
    [busy, setBusy] = useState(false)
  const count = nights(arrival, departure)
  async function submit(e) {
    e.preventDefault()
    setErr('')
    if (count < 1 || count > 365)
      return setErr('Продолжительность поездки — от 1 до 365 ночей')
    if (!user) {
      const selection = new URLSearchParams({ arrival, departure, guests })
      return nav('/login', { state: { from: loc.pathname + '?' + selection } })
    }
    setBusy(true)
    try {
      await api('/listings/' + item.id + '/bookings', {
        method: 'POST',
        body: { arrival, departure, guests: Number(guests) },
      })
      nav('/trips', { state: { message: 'Бронирование подтверждено' } })
    } catch (e) {
      setErr(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <aside className="panel booking">
      <div className="booking-price">
        <b>{money(item.price)}</b> / ночь
      </div>
      {user?.id === item.owner_id ? (
        <Link className="primary" to={'/host/' + item.id + '/edit'}>
          Редактировать объявление
        </Link>
      ) : (
        <form onSubmit={submit}>
          <div className="pair">
            <Field label="Заезд">
              <input
                type="date"
                required
                min={day()}
                value={arrival}
                onChange={(e) => setA(e.target.value)}
              />
            </Field>
            <Field label="Выезд">
              <input
                type="date"
                required
                min={arrival ? day(1, arrival + 'T12:00:00') : day(1)}
                value={departure}
                onChange={(e) => setD(e.target.value)}
              />
            </Field>
          </div>
          <Field label="Количество гостей">
            <select value={guests} onChange={(e) => setG(e.target.value)}>
              {Array.from({ length: item.capacity }, (_, i) => (
                <option key={i}>{i + 1}</option>
              ))}
            </select>
          </Field>
          {count > 0 && (
            <div className="total">
              <span>Ночей · {count}</span>
              <b>Итого {money(item.price * count)}</b>
            </div>
          )}
          <Problem message={error} />
          <button className="primary wide" disabled={busy}>
            {busy ? 'Бронируем…' : 'Забронировать'}
          </button>
        </form>
      )}
    </aside>
  )
}
function ReviewForm({ item, existing, done, cancel }) {
  const [text, setText] = useState(existing?.text || ''),
    [rating, setRating] = useState(existing?.rating || 5)
  const [error, setErr] = useState(''),
    [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    if (text.trim().length < 5) return setErr('Добавьте минимум пять символов')
    setBusy(true)
    setErr('')
    try {
      await api(
        existing
          ? '/reviews/' + existing.id
          : '/listings/' + item.id + '/reviews',
        {
          method: existing ? 'PUT' : 'POST',
          body: { text: text.trim(), rating: Number(rating) },
        },
      )
      done()
    } catch (e) {
      setErr(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="stack" onSubmit={submit}>
      <Field label="Оценка">
        <select value={rating} onChange={(e) => setRating(e.target.value)}>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </Field>
      <Field label="Ваш отзыв">
        <textarea
          required
          minLength="5"
          maxLength="2000"
          rows="3"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </Field>
      <Problem message={error} />
      <div className="actions">
        <button type="button" className="secondary" onClick={cancel}>
          Отмена
        </button>
        <button className="primary" disabled={busy}>
          {busy ? 'Сохраняем…' : 'Сохранить отзыв'}
        </button>
      </div>
    </form>
  )
}
function MemberReview({ item, own, reload }) {
  const trips = useData('/me/bookings'),
    [edit, show] = useState(false),
    [error, setErr] = useState(''),
    [busy, setBusy] = useState(false)
  async function remove() {
    if (!window.confirm('Удалить ваш отзыв?')) return
    setBusy(true)
    try {
      await api('/reviews/' + own.id, { method: 'DELETE' })
      reload()
    } catch (e) {
      setErr(e.message)
    } finally {
      setBusy(false)
    }
  }
  if (trips.loading || trips.error) return <Feedback state={trips} />
  if (
    !own &&
    !trips.data.some(
      (b) => b.listing_id === item.id && b.status === 'Завершено',
    )
  )
    return (
      <p className="muted">Оставить отзыв можно после завершённой поездки.</p>
    )
  if (edit)
    return (
      <ReviewForm
        item={item}
        existing={own}
        done={() => {
          show(false)
          reload()
        }}
        cancel={() => show(false)}
      />
    )
  return (
    <div>
      <button className="secondary" onClick={() => show(true)}>
        {own ? 'Изменить отзыв' : 'Оставить отзыв'}
      </button>{' '}
      {own && (
        <button className="link-btn danger" disabled={busy} onClick={remove}>
          Удалить отзыв
        </button>
      )}
      <Problem message={error} />
    </div>
  )
}
export default function Detail() {
  const { id } = useParams(),
    { user } = useSession(),
    [rev, reload] = useState(0)
  const itemState = useData('/listings/' + id, rev),
    reviews = useData('/listings/' + id + '/reviews', rev)
  const item = itemState.data
  const location = useLocation()
  useEffect(() => {
    if (item && location.hash === '#reviews')
      document.getElementById('reviews')?.scrollIntoView()
  }, [item?.id, location.hash])
  if (!item) return <Feedback state={itemState} />
  return (
    <section className="inner">
      <Back />
      <div className="detail-title">
        <div>
          <p className="location">
            <MapPin size={16} />
            {item.city} · {item.address}
          </p>
          <h1>{item.title}</h1>
        </div>
        <div className="detail-heart">
          <HeartButton id={item.id} />
        </div>
      </div>
      <div className="detail-layout">
        <div>
          <img
            className="detail-img"
            src={imageUrl(item.image)}
            alt={item.title}
          />
          <div className="specs">
            <span>
              <House />
              {item.kind}
            </span>
            <span>
              <UsersRound />
              Гостей до {item.capacity}
            </span>
            {item.rating && (
              <span>
                <Star />
                {item.rating.toFixed(1)} · Отзывов {item.review_count}
              </span>
            )}
          </div>
          <section className="block">
            <h2>О жилье</h2>
            <p>{item.description}</p>
            <p className="muted">Хозяин · {item.host}</p>
          </section>
          <section className="block">
            <h2>Удобства</h2>
            <div className="specs">
              {item.amenities.length ? (
                item.amenities.map((a) => (
                  <span key={a}>
                    <Check />
                    {a}
                  </span>
                ))
              ) : (
                <span>Не указаны</span>
              )}
            </div>
          </section>
          <section id="reviews" className="block">
            <h2>Отзывы гостей</h2>
            <Feedback state={reviews} />
            {reviews.data && (
              <>
                {reviews.data.length === 0 && <p>Пока нет отзывов.</p>}
                {reviews.data.map((r) => (
                  <article className="review" key={r.id}>
                    <div className="heading-row">
                      <b>{r.author}</b>
                      <span className="rating">
                        <Star size={14} />
                        {r.rating}
                      </span>
                    </div>
                    <small>
                      {prettyDate(r.created)} {r.created.slice(0, 4)}
                    </small>
                    <p>{r.text}</p>
                  </article>
                ))}
                {user && (
                  <MemberReview
                    item={item}
                    own={reviews.data.find((r) => r.user_id === user.id)}
                    reload={() => reload((n) => n + 1)}
                  />
                )}
              </>
            )}
          </section>
        </div>
        <Reservation key={item.id} item={item} />
      </div>
    </section>
  )
}
