import React, { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Heart, House, LoaderCircle, SearchX } from 'lucide-react'
import { api } from './api'
import { useSession } from './state'

export const kinds = ['Квартира', 'Дом', 'Домик', 'Студия']
export const amenities = [
  'Wi-Fi',
  'Кухня',
  'Парковка',
  'Кондиционер',
  'Балкон',
  'Камин',
]
export const photos = [
  'chalet',
  'loft',
  'cabin',
  'studio',
  'villa',
  'flat',
  'room',
]
export const imageUrl = (image) => '/images/' + image + '.jpg'
export const money = (n) => new Intl.NumberFormat('ru-RU').format(n) + ' ₽'
export function useData(path, revision = 0) {
  const [state, set] = useState({ loading: true })
  useEffect(() => {
    const abort = new AbortController()
    set({ loading: true })
    api(path, { signal: abort.signal })
      .then((data) => {
        if (!abort.signal.aborted) set({ data })
      })
      .catch((e) => {
        if (!abort.signal.aborted) set({ error: e.message })
      })
    return () => abort.abort()
  }, [path, revision])
  return state
}
export function Feedback({ state }) {
  if (state.error)
    return (
      <p className="notice error" role="alert">
        {state.error}
      </p>
    )
  if (state.loading)
    return (
      <p className="loading" role="status">
        <LoaderCircle size={18} /> Загружаем…
      </p>
    )
  return null
}
export function Empty({ title, children }) {
  return (
    <section className="empty">
      <SearchX size={32} />
      <h2>{title}</h2>
      {children}
    </section>
  )
}
export function Brand() {
  return (
    <Link className="brand" to="/" aria-label="Гостим, на главную">
      <span>
        <House size={23} strokeWidth={2} />
      </span>
      гостим
    </Link>
  )
}
export function HeartButton({ id }) {
  const { user, favorites, refreshFavorites } = useSession()
  const location = useLocation(),
    nav = useNavigate()
  const saved = favorites.some((x) => x.id === id)
  const [pending, setPending] = useState(false),
    [error, setError] = useState('')
  async function toggle() {
    if (!user)
      return nav('/login', {
        state: { from: location.pathname + location.search },
      })
    setPending(true)
    setError('')
    try {
      await api('/me/favorites/' + id, { method: saved ? 'DELETE' : 'PUT' })
      await refreshFavorites()
    } catch (e) {
      setError(e.message)
    } finally {
      setPending(false)
    }
  }
  return (
    <>
      <button
        className={'heart ' + (saved ? 'saved' : '')}
        type="button"
        aria-label={saved ? 'Убрать из избранного' : 'В избранное'}
        aria-pressed={saved}
        onClick={toggle}
        disabled={pending}
      >
        <Heart size={18} />
      </button>
      {error && (
        <span className="card-error" role="alert">
          {error}
        </span>
      )}
    </>
  )
}
export function Card({ item, search = '' }) {
  const href = '/stays/' + item.id + search
  const heading = item.kind + ', ' + item.city
  return (
    <article className="card">
      <Link to={href} className="card-cover">
        <img src={imageUrl(item.image)} alt={item.title} loading="lazy" />
      </Link>
      <HeartButton id={item.id} />
      <div className="card-info">
        <h3>
          <Link to={href}>{heading}</Link>
        </h3>
        <div className="card-meta">
          <span>
            <strong>{money(item.price)}</strong> за ночь
          </span>
        </div>
      </div>
    </article>
  )
}
export function Grid({ items, search }) {
  return (
    <div className="grid">
      {items.map((item) => (
        <Card key={item.id} item={item} search={search} />
      ))}
    </div>
  )
}
export function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}
export function Problem({ message }) {
  return message ? (
    <p role="alert" className="notice error">
      {message}
    </p>
  ) : null
}
export function Back() {
  return (
    <Link className="back" to="/">
      ‹ В каталог
    </Link>
  )
}
