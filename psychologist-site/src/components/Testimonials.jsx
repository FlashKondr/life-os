import { Quote } from 'lucide-react'
import { testimonials } from '../content/site.js'
import Reveal from './Reveal.jsx'
import styles from './Testimonials.module.css'

export default function Testimonials() {
  return (
    <section className="section" id="testimonials">
      <div className="container">
        <Reveal className={styles.head}>
          <span className="eyebrow">Досвід клієнтів</span>
          <h2 className="section-title">{testimonials.title}</h2>
          <p className="section-subtitle">{testimonials.subtitle}</p>
        </Reveal>

        <ul className={styles.grid}>
          {testimonials.items.map((item, index) => (
            <Reveal
              as="li"
              key={item.author}
              delay={index * 90}
              className={`card ${styles.item}`}
            >
              <Quote size={28} aria-hidden="true" className={styles.quoteIcon} />
              <blockquote>{item.text}</blockquote>
              <cite className={styles.author}>{item.author}</cite>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
