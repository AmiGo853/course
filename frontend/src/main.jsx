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
import { Compass, Heart, House, Luggage, UserRound } from 'lucide-react'
import Catalog from './Catalog'
import Detail from './Detail'
import { Auth, Favorites, Profile, Trips } from './Account'
import { EditListing, Host, NewListing } from './Host'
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
              <Compass />
              Поиск жилья
            </NavLink>
            <NavLink to="/favorites">
              <Heart />
              Избранное
            </NavLink>
            <NavLink to="/trips">
              <Luggage />
              Поездки
            </NavLink>
          </nav>
          <div className="header-account">
            {user && (
              <Link className="host-link" to="/host">
                <House size={16} />
                Моё жильё
              </Link>
            )}
            <Link className="login" to={user ? '/profile' : '/login'}>
              <UserRound size={17} />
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
        <Route index element={<Catalog />} />
        <Route path="stays/:id" element={<Detail />} />
        <Route path="login" element={<Auth key="login" />} />
        <Route path="register" element={<Auth key="register" register />} />
        <Route element={<Private />}>
          <Route path="favorites" element={<Favorites />} />
          <Route path="trips" element={<Trips />} />
          <Route path="profile" element={<Profile />} />
          <Route path="host" element={<Host />} />
          <Route path="host/new" element={<NewListing />} />
          <Route path="host/:id/edit" element={<EditListing />} />
        </Route>
        <Route
          path="*"
          element={
            <Empty title="Страница не найдена">
              <Link className="primary" to="/">
                Вернуться в каталог
              </Link>
            </Empty>
          }
        />
      </Route>
    </Routes>
  </BrowserRouter>,
)
