import React, { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { api } from './api'
import {
  amenities,
  Back,
  Empty,
  Feedback,
  Field,
  imageUrl,
  kinds,
  money,
  photos,
  Problem,
  useData,
} from './shared'
import { useSession } from './state'

export function Host() {
  const [rev, refresh] = useState(0),
    result = useData('/me/listings', rev)
  const [error, setErr] = useState(''),
    [busy, setBusy] = useState(null)
  const { refreshFavorites } = useSession()
  async function remove(item) {
    if (!window.confirm('Снять «' + item.title + '» с публикации?')) return
    setBusy(item.id)
    setErr('')
    try {
      await api('/listings/' + item.id, { method: 'DELETE' })
      refresh((n) => n + 1)
      await refreshFavorites()
    } catch (e) {
      setErr(e.message)
    } finally {
      setBusy(null)
    }
  }
  return (
    <section className="inner">
      <Back />
      <div className="heading-row">
        <h1>Мои объявления</h1>
        <Link to="/host/new" className="primary">
          <Plus size={16} />
          Добавить жильё
        </Link>
      </div>
      <Feedback state={result} />
      <Problem message={error} />
      {result.data &&
        (result.data.length ? (
          <div className="rows">
            {result.data.map((x) => (
              <article className="trip" key={x.id}>
                <img src={imageUrl(x.image)} alt={x.title} />
                <div className="trip-body">
                  <small>
                    {x.city} · {x.kind}
                  </small>
                  <h2>
                    <Link to={'/stays/' + x.id}>{x.title}</Link>
                  </h2>
                  <b>{money(x.price)} / ночь</b>
                </div>
                <div className="trip-actions">
                  <Link className="secondary" to={'/host/' + x.id + '/edit'}>
                    Редактировать
                  </Link>
                  <button
                    disabled={busy === x.id}
                    className="link-btn danger"
                    onClick={() => remove(x)}
                  >
                    Снять с публикации
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <Empty title="У вас пока нет объявлений">
            <p>Добавьте своё жильё, чтобы принимать бронирования.</p>
          </Empty>
        ))}
    </section>
  )
}
const initial = {
  title: '',
  city: '',
  address: '',
  description: '',
  kind: 'Квартира',
  price: '',
  capacity: 2,
  image: 'loft',
  amenities: [],
}
function Editor({ item }) {
  const [f, set] = useState(item || initial),
    [busy, setBusy] = useState(false),
    [error, setErr] = useState(''),
    nav = useNavigate()
  const { refreshFavorites } = useSession()
  const change = (k, v) => set((prev) => ({ ...prev, [k]: v }))
  async function submit(e) {
    e.preventDefault()
    setErr('')
    if (
      f.title.trim().length < 3 ||
      f.city.trim().length < 2 ||
      f.address.trim().length < 3 ||
      f.description.trim().length < 10
    )
      return setErr('Проверьте длину названия, города, адреса и описания')
    const data = Object.fromEntries(Object.keys(initial).map((k) => [k, f[k]]))
    setBusy(true)
    try {
      await api('/listings' + (item ? '/' + item.id : ''), {
        method: item ? 'PUT' : 'POST',
        body: { ...data, price: Number(f.price), capacity: Number(f.capacity) },
      })
      await refreshFavorites()
      nav('/host')
    } catch (e) {
      setErr(e.message)
    } finally {
      setBusy(false)
    }
  }
  const input = (key, label, min, max) => (
    <Field label={label}>
      <input
        required
        minLength={min}
        maxLength={max}
        value={f[key]}
        onChange={(e) => change(key, e.target.value)}
      />
    </Field>
  )
  return (
    <section className="inner narrow">
      <Link className="back" to="/host">
        ‹ Мои объявления
      </Link>
      <h1>{item ? 'Редактировать жильё' : 'Добавить жильё'}</h1>
      <form className="panel stack" onSubmit={submit}>
        {input('title', 'Название', 3, 100)}
        <div className="pair">
          {input('city', 'Город', 2, 80)}
          <Field label="Тип жилья">
            <select
              value={f.kind}
              onChange={(e) => change('kind', e.target.value)}
            >
              {kinds.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </Field>
        </div>
        {input('address', 'Адрес', 3, 150)}
        <div className="pair">
          <Field label="Цена за ночь, ₽">
            <input
              type="number"
              min="1"
              max="1000000"
              required
              value={f.price}
              onChange={(e) => change('price', e.target.value)}
            />
          </Field>
          <Field label="Вместимость">
            <input
              type="number"
              min="1"
              max="30"
              required
              value={f.capacity}
              onChange={(e) => change('capacity', e.target.value)}
            />
          </Field>
        </div>
        <Field label="Описание">
          <textarea
            rows="4"
            required
            minLength="10"
            maxLength="4000"
            value={f.description}
            onChange={(e) => change('description', e.target.value)}
          />
        </Field>
        <fieldset>
          <legend>Удобства</legend>
          <div className="checks">
            {amenities.map((a) => (
              <label key={a}>
                <input
                  type="checkbox"
                  checked={f.amenities.includes(a)}
                  onChange={(e) =>
                    change(
                      'amenities',
                      e.target.checked
                        ? [...f.amenities, a]
                        : f.amenities.filter((x) => x !== a),
                    )
                  }
                />
                {a}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Выберите обложку</legend>
          <div className="photo-options">
            {photos.map((p, i) => (
              <label key={p}>
                <input
                  type="radio"
                  name="image"
                  checked={p === f.image}
                  onChange={() => change('image', p)}
                  aria-label={'Обложка ' + (i + 1)}
                />
                <img src={imageUrl(p)} alt={'Вариант ' + (i + 1)} />
              </label>
            ))}
          </div>
        </fieldset>
        <Problem message={error} />
        <button className="primary" disabled={busy}>
          {busy ? 'Сохраняем…' : item ? 'Сохранить' : 'Опубликовать'}
        </button>
      </form>
    </section>
  )
}
export function EditListing() {
  const { id } = useParams(),
    result = useData('/listings/' + id),
    { user } = useSession()
  if (!result.data) return <Feedback state={result} />
  return result.data.owner_id === user.id ? (
    <Editor key={id} item={result.data} />
  ) : (
    <Problem message="Это объявление принадлежит другому пользователю" />
  )
}
export function NewListing() {
  return <Editor />
}
