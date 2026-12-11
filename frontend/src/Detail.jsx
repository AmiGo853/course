import React from 'react'
import { Link, useParams } from 'react-router-dom'
import { Check, MapPin, UsersRound, House } from 'lucide-react'
import { Back, Feedback, HeartButton, imageUrl, money, useData } from './shared'
import { useSession } from './state'

export default function Detail() {
  const { id } = useParams()
  const { user } = useSession()
  const itemState = useData('/listings/' + id)
  const item = itemState.data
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
        </div>
        <aside className="panel booking">
          <div className="booking-price">
            <b>{money(item.price)}</b> / ночь
          </div>
          {user?.id === item.owner_id && (
            <Link className="primary" to={'/host/' + item.id + '/edit'}>
              Редактировать объявление
            </Link>
          )}
        </aside>
      </div>
    </section>
  )
}
