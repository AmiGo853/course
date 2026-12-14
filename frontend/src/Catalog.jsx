import React, { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  MapPin,
  CalendarDays,
  UsersRound,
  Search,
  SlidersHorizontal,
  LayoutGrid,
  Building2,
  House,
  BedDouble,
  ChevronDown,
  X,
} from 'lucide-react'
import {
  amenities,
  day,
  Empty,
  Feedback,
  Field,
  Grid,
  kinds,
  nights,
  prettyDate,
  Problem,
  useData,
} from './shared'

const tabs = [
  ['Все варианты', LayoutGrid],
  ['Квартиры', Building2],
  ['Дома', House],
  ['Студии', BedDouble],
]
const blanks = {
  q: '',
  arrival: '',
  departure: '',
  guests: '1',
  kind: '',
  min_price: '',
  max_price: '',
  amenities: [],
}
function parse(params) {
  const f = { ...blanks }
  for (const k of Object.keys(f))
    f[k] = k === 'amenities' ? params.getAll(k) : params.get(k) || blanks[k]
  return f
}
function encode(f) {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(f)) {
    if (Array.isArray(v)) v.forEach((x) => p.append(k, x))
    else if (v && !(k === 'guests' && v === '1')) p.set(k, v)
  }
  return p
}
function Filters({ applied, apply, close }) {
  const [f, set] = useState(applied)
  const modal = useRef(null)
  useEffect(() => {
    modal.current.showModal()
  }, [])
  return (
    <dialog ref={modal} onCancel={close} className="dialog">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          apply(f)
          close()
        }}
      >
        <div className="heading-row">
          <h2>Фильтры</h2>
          <button
            className="icon-btn"
            type="button"
            aria-label="Закрыть"
            onClick={close}
          >
            <X />
          </button>
        </div>
        <h3>Цена за ночь</h3>
        <div className="pair">
          <Field label="От, ₽">
            <input
              type="number"
              min="0"
              max={f.max_price || 1000000}
              placeholder="0"
              value={f.min_price}
              onChange={(e) => set({ ...f, min_price: e.target.value })}
            />
          </Field>
          <Field label="До, ₽">
            <input
              type="number"
              min={f.min_price || 0}
              max="1000000"
              placeholder="Без ограничения"
              value={f.max_price}
              onChange={(e) => set({ ...f, max_price: e.target.value })}
            />
          </Field>
        </div>
        <h3>Удобства</h3>
        <div className="checks">
          {amenities.map((a) => (
            <label key={a}>
              <input
                type="checkbox"
                checked={f.amenities.includes(a)}
                onChange={(e) =>
                  set({
                    ...f,
                    amenities: e.target.checked
                      ? [...f.amenities, a]
                      : f.amenities.filter((x) => x !== a),
                  })
                }
              />
              {a}
            </label>
          ))}
        </div>
        <div className="actions">
          <button
            type="button"
            className="link-btn"
            onClick={() =>
              set({ ...f, min_price: '', max_price: '', amenities: [] })
            }
          >
            Сбросить
          </button>
          <button className="primary">Показать жильё</button>
        </div>
      </form>
    </dialog>
  )
}
function SearchBar({ applied, apply }) {
  const [form, set] = useState(applied),
    [dates, open] = useState(false),
    [err, error] = useState('')
  const panel = useRef(null)
  useEffect(() => {
    set(applied)
    error('')
  }, [JSON.stringify(applied)])
  useEffect(() => {
    function outside(e) {
      if (!panel.current?.contains(e.target)) open(false)
    }
    function escape(e) {
      if (e.key === 'Escape') open(false)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [])
  function submit(e) {
    e.preventDefault()
    if (
      (form.arrival || form.departure) &&
      (!form.arrival ||
        !form.departure ||
        form.arrival < day() ||
        nights(form.arrival, form.departure) < 1 ||
        nights(form.arrival, form.departure) > 365)
    ) {
      error('Выберите заезд и выезд на срок от 1 до 365 ночей')
      open(true)
      return
    }
    error('')
    open(false)
    apply(form)
  }
  return (
    <form className="searchbar" onSubmit={submit}>
      <label className="search-cell">
        <MapPin />
        <span>
          <b>Куда едем?</b>
          <input
            value={form.q}
            placeholder="Город или место"
            maxLength="100"
            onChange={(e) => set({ ...form, q: e.target.value })}
          />
        </span>
      </label>
      <div className="date-wrap" ref={panel}>
        <button
          className="search-cell dates"
          type="button"
          onClick={() => open(!dates)}
          aria-expanded={dates}
        >
          <CalendarDays />
          <span>
            <b>Даты поездки</b>
            <small>
              {form.arrival && form.departure
                ? prettyDate(form.arrival) + ' — ' + prettyDate(form.departure)
                : 'Добавить даты'}
            </small>
          </span>
          <ChevronDown size={14} />
        </button>
        {dates && (
          <div className="date-pop">
            <Field label="Заезд">
              <input
                aria-label="Дата заезда"
                type="date"
                min={day()}
                value={form.arrival}
                onChange={(e) => set({ ...form, arrival: e.target.value })}
              />
            </Field>
            <Field label="Выезд">
              <input
                aria-label="Дата выезда"
                type="date"
                min={form.arrival ? day(1, form.arrival + 'T12:00:00') : day(1)}
                value={form.departure}
                onChange={(e) => set({ ...form, departure: e.target.value })}
              />
            </Field>
            <Problem message={err} />
            <div className="actions">
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  set({ ...form, arrival: '', departure: '' })
                  error('')
                }}
              >
                Сбросить
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => open(false)}
              >
                Готово
              </button>
            </div>
          </div>
        )}
      </div>
      <label className="search-cell guest">
        <UsersRound />
        <span>
          <b>Гости</b>
          <select
            aria-label="Количество гостей"
            value={form.guests}
            onChange={(e) => set({ ...form, guests: e.target.value })}
          >
            {Array.from({ length: 30 }, (_, i) => (
              <option key={i} value={i + 1}>
                {i + 1}{' '}
                {new Intl.PluralRules('ru').select(i + 1) === 'one'
                  ? 'гость'
                  : new Intl.PluralRules('ru').select(i + 1) === 'few'
                    ? 'гостя'
                    : 'гостей'}
              </option>
            ))}
          </select>
        </span>
      </label>
      <button className="primary search-submit">
        <Search size={19} />
        Найти жильё
      </button>
    </form>
  )
}
export default function Catalog() {
  const [search, setParams] = useSearchParams(),
    [filters, show] = useState(false)
  const params = new URLSearchParams(search)
  if (params.get('kind') === 'Домик') params.set('kind', 'Дом')
  const f = parse(params),
    result = useData('/listings?' + params)
  const apply = (obj) => setParams(encode(obj))
  const extra = Number(Boolean(f.min_price || f.max_price)) + f.amenities.length
  return (
    <>
      <SearchBar applied={f} apply={apply} />
      <section className="catalog">
        <div className="heading-row">
          <h1>Каталог жилья</h1>
          <button className="secondary filter-btn" onClick={() => show(true)}>
            <SlidersHorizontal size={17} />
            Фильтры{extra > 0 && ' · ' + extra}
          </button>
        </div>
        <div className="tabs">
          {tabs.map(([label, Icon], i) => (
            <button
              key={label}
              aria-pressed={(f.kind || '') === (kinds[i - 1] || '')}
              className={
                (f.kind || '') === (kinds[i - 1] || '') ? 'active' : ''
              }
              onClick={() => apply({ ...f, kind: kinds[i - 1] || '' })}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>
        <Feedback state={result} />
        {result.data &&
          (result.data.length ? (
            <Grid items={result.data} search={'?' + params} />
          ) : (
            <Empty title="Жильё не найдено">
              <p>Попробуйте другие даты или расширьте поиск.</p>
              <button className="secondary" onClick={() => apply(blanks)}>
                Сбросить параметры
              </button>
            </Empty>
          ))}
      </section>
      {filters && (
        <Filters applied={f} apply={apply} close={() => show(false)} />
      )}
    </>
  )
}
