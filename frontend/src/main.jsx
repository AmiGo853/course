import React, { useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BrowserRouter,
  Link,
  NavLink,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'
import { Auth, Profile } from './Account'
import { Brand, Empty, Feedback, Problem } from './shared'
import { useSession } from './state'
import './style.css'

function Private() {
  const { ready, user, error } = useSession(),
    location = useLocation()
  if (!ready) return <Feedback state={{ loading: true }} />
  if (error) return <Problem message={error} />
  return user ? (
    <Outlet />
  ) : (
    <Navigate
      to="/login"
      replace
      state={{ from: location.pathname + location.search }}
    />
  )
}
function Layout() {
  const { user, error, restore } = useSession(),
    location = useLocation()
  useEffect(() => {
    restore()
  }, [restore])
  useEffect(() => {
    if (!location.hash) window.scrollTo(0, 0)
  }, [location.pathname])
  return (
    <>
      <a href="#main" className="skip">
        К содержанию
      </a>
      <header>
        <div className="shell header-inner">
          <Brand />
          <nav aria-label="Основная навигация">
            <NavLink end to="/">
              Главная
            </NavLink>
          </nav>
          <div className="header-account">
            <Link className="login" to={user ? '/profile' : '/login'}>
              {user ? user.name : 'Войти'}
            </Link>
          </div>
        </div>
      </header>
      <main id="main" className="shell">
        <Problem message={error} />
        <Outlet />
      </main>
      <footer>
        <div className="shell foot">
          <Brand />
          <span>Сервис аренды жилья</span>
        </div>
      </footer>
    </>
  )
}
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <Routes>
      <Route element={<Layout />}>
        <Route
          index
          element={
            <section className="inner">
              <h1>Гостим — аренда жилья</h1>
            </section>
          }
        />
        <Route path="login" element={<Auth key="login" />} />
        <Route path="register" element={<Auth key="register" register />} />
        <Route element={<Private />}>
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route
          path="*"
          element={
            <Empty title="Страница не найдена">
              <Link className="primary" to="/">
                На главную
              </Link>
            </Empty>
          }
        />
      </Route>
    </Routes>
  </BrowserRouter>,
)
