import {
  BatteryLow,
  Compass,
  HeartHandshake,
  Leaf,
  ShieldAlert,
  Sparkles,
  Waves,
} from 'lucide-react'
import { services } from '../content/site.js'
import Reveal from './Reveal.jsx'
import styles from './Services.module.css'

// Назви іконок із src/content/site.js зіставляються з компонентами тут.
const icons = { BatteryLow, Compass, HeartHandshake, ShieldAlert, Sparkles, Waves }

export default function Services() {
  return (
    <section className="section section--alt" id="services">
      <div className="container">
        <Reveal className={styles.head}>
          <span className="eyebrow">Напрями роботи</span>
          <h2 className="section-title">{services.title}</h2>
          <p className="section-subtitle">{services.subtitle}</p>
        </Reveal>

        <ul className={styles.grid}>
          {services.items.map((item, index) => {
            const Icon = icons[item.icon] ?? Leaf
            return (
              <Reveal as="li" key={item.title} delay={index * 70} className={`card ${styles.item}`}>
                <span className={styles.icon}>
                  <Icon size={22} aria-hidden="true" />
                </span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </Reveal>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
