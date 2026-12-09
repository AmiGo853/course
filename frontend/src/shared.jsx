import React from 'react'
import { Link } from 'react-router-dom'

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
        Загружаем…
      </p>
    )
  return null
}
export function Empty({ title, children }) {
  return (
    <section className="empty">
      <h2>{title}</h2>
      {children}
    </section>
  )
}
export function Brand() {
  return (
    <Link className="brand" to="/" aria-label="Гостим, на главную">
      гостим
    </Link>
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
      ‹ На главную
    </Link>
  )
}
