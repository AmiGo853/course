import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { House } from 'lucide-react'
import { api } from './api'
import { useSession } from './state'
import {
  Back,
  Empty,
  Feedback,
  Field,
  Grid,
  imageUrl,
  money,
  prettyDate,
  Problem,
  useData,
} from './shared'

export function Auth({ register = false }) {
  const { signIn } = useSession(),
    nav = useNavigate(),
    location = useLocation()
  const [email, setEmail] = useState(''),
    [name, setName] = useState(''),
    [password, setPassword] = useState('')
  const [error, setErr] = useState(''),
    [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    setErr('')
    if (register && name.trim().length < 2)
      return setErr('Введите имя длиной от двух символов')
    setBusy(true)
    try {
      const data = await api('/auth/' + (register ? 'register' : 'login'), {
        method: 'POST',
        body: { email, password, ...(register && { name: name.trim() }) },
      })
      await signIn(data)
      const target = location.state?.from
      nav(
        typeof target === 'string' &&
          target.startsWith('/') &&
          !target.startsWith('//')
          ? target
          : '/',
        { replace: true },
      )
    } catch (e) {
      setErr(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="auth-layout">
      <div className="auth-photo" role="img" aria-label="Горное озеро" />
      <div className="auth-box">
        <Back />
        <h1>{register ? 'Регистрация' : 'С возвращением'}</h1>
        <p className="muted">
          {register
            ? 'Создайте аккаунт, чтобы бронировать жильё.'
            : 'Войдите, чтобы управлять поездками и избранным.'}
        </p>
        <form className="stack" onSubmit={submit}>
          {register && (
            <Field label="Имя">
              <input
                required
                minLength="2"
                maxLength="80"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
          )}
          <Field label="Электронная почта">
            <input
              type="email"
              autoComplete="email"
              maxLength="254"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="Пароль">
            <input
              type="password"
              autoComplete={register ? 'new-password' : 'current-password'}
              required
              minLength={register ? 8 : 1}
              maxLength="128"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <Problem message={error} />
          <button className="primary" disabled={busy}>
            {busy ? 'Подождите…' : register ? 'Создать аккаунт' : 'Войти'}
          </button>
        </form>
        <p>
          {register ? 'Уже есть аккаунт?' : 'Впервые здесь?'}{' '}
          <Link
            className="text-link"
            state={location.state}
            to={register ? '/login' : '/register'}
          >
            {register ? 'Войти' : 'Зарегистрироваться'}
          </Link>
        </p>
      </div>
    </div>
  )
}
export function Favorites() {
  const { favorites } = useSession()
  return (
    <section className="inner">
      <Back />
      <h1>Избранное</h1>
      {favorites.length ? (
        <Grid items={favorites} />
      ) : (
        <Empty title="Здесь будет избранное">
          <p>Нажмите на сердце у понравившегося жилья.</p>
          <Link className="primary" to="/">
            Найти жильё
          </Link>
        </Empty>
      )}
    </section>
  )
}
export function Trips() {
  const [rev, refresh] = useState(0),
    state = useData('/me/bookings', rev),
    location = useLocation()
  const [error, setErr] = useState(''),
    [busy, setBusy] = useState(null)
  async function cancel(id) {
    if (!window.confirm('Отменить это бронирование?')) return
    setBusy(id)
    setErr('')
    try {
      await api('/bookings/' + id + '/cancel', { method: 'POST' })
      refresh((n) => n + 1)
    } catch (e) {
      setErr(e.message)
    } finally {
      setBusy(null)
    }
  }
  return (
    <section className="inner">
      <Back />
      <h1>Мои поездки</h1>
      {location.state?.message && (
        <p className="notice" role="status">
          {location.state.message}
        </p>
      )}
      <Feedback state={state} />
      <Problem message={error} />
      {state.data &&
        (state.data.length ? (
          <div className="rows">
            {state.data.map((b) => (
              <article className="trip" key={b.id}>
                <img src={imageUrl(b.image)} alt={b.title} />
                <div className="trip-body">
                  <small>{b.city}</small>
                  <h2>
                    {b.archived ? (
                      b.title
                    ) : (
                      <Link to={'/stays/' + b.listing_id}>{b.title}</Link>
                    )}
                  </h2>
                  <p>
                    {prettyDate(b.arrival)} {b.arrival.slice(0, 4)} —{' '}
                    {prettyDate(b.departure)} {b.departure.slice(0, 4)} · Гостей{' '}
                    {b.guests}
                  </p>
                  <b>{money(b.total)}</b>
                </div>
                <div className="trip-actions">
                  <span
                    className={
                      'status ' + (b.status === 'Отменено' ? 'cancelled' : '')
                    }
                  >
                    {b.status}
                  </span>
                  {b.can_cancel && (
                    <button
                      className="link-btn danger"
                      disabled={busy === b.id}
                      onClick={() => cancel(b.id)}
                    >
                      Отменить бронь
                    </button>
                  )}
                  {b.status === 'Завершено' && !b.archived && (
                    <Link
                      className="text-link"
                      to={'/stays/' + b.listing_id + '#reviews'}
                    >
                      К отзывам
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <Empty title="Поездок пока нет">
            <p>Забронированное жильё появится здесь.</p>
            <Link className="primary" to="/">
              В каталог
            </Link>
          </Empty>
        ))}
    </section>
  )
}
export function Profile() {
  const { user, updateUser, logout } = useSession(),
    nav = useNavigate()
  const [name, setName] = useState(user.name),
    [bio, setBio] = useState(user.bio),
    [error, setErr] = useState(''),
    [saved, setSaved] = useState(false),
    [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    setSaved(false)
    setErr('')
    if (name.trim().length < 2)
      return setErr('Введите имя длиной от двух символов')
    setBusy(true)
    try {
      updateUser(
        await api('/me', { method: 'PATCH', body: { name: name.trim(), bio } }),
      )
      setSaved(true)
    } catch (e) {
      setErr(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="inner narrow">
      <Back />
      <h1>Мой профиль</h1>
      <form className="panel stack" onSubmit={submit}>
        <div className="account-id">
          <span className="avatar">{user.name[0]}</span>
          <div>
            <b>{user.name}</b>
            <p>{user.email}</p>
          </div>
        </div>
        <Field label="Имя">
          <input
            required
            minLength="2"
            maxLength="80"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setSaved(false)
            }}
          />
        </Field>
        <Field label="О себе">
          <textarea
            rows="4"
            maxLength="1000"
            value={bio}
            onChange={(e) => {
              setBio(e.target.value)
              setSaved(false)
            }}
          />
        </Field>
        <Problem message={error} />
        {saved && (
          <p role="status" className="notice">
            Профиль сохранён
          </p>
        )}
        <button disabled={busy} className="primary">
          {busy ? 'Сохраняем…' : 'Сохранить изменения'}
        </button>
      </form>
      <div className="actions">
        <Link to="/host" className="secondary">
          <House size={16} />
          Мои объявления
        </Link>
        <button
          className="link-btn"
          onClick={() => {
            logout()
            nav('/')
          }}
        >
          Выйти
        </button>
      </div>
    </section>
  )
}
