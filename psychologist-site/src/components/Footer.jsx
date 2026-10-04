import { ArrowUp } from 'lucide-react'
import { contacts, nav, person } from '../content/site.js'
import styles from './Footer.module.css'

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.brand}>
          <strong>{person.fullName}</strong>
          <span>{person.role}</span>
          <a href={`mailto:${contacts.email}`}>{contacts.email}</a>
        </div>

        <nav className={styles.links} aria-label="Навігація у підвалі">
          {nav.map((item) => (
            <a key={item.id} href={`#${item.id}`}>
              {item.label}
            </a>
          ))}
        </nav>

        <a href="#top" className={styles.toTop}>
          <ArrowUp size={16} aria-hidden="true" />
          Нагору
        </a>
      </div>

      <div className={`container ${styles.bottom}`}>
        <p>
          © {new Date().getFullYear()} {person.fullName}. Усі права захищені.
        </p>
        <p>Сайт має інформаційний характер і не замінює медичну допомогу.</p>
      </div>
    </footer>
  )
}
