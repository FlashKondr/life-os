import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { nav, person } from '../content/site.js'
import styles from './Header.module.css'

export default function Header() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Поки відкрите мобільне меню — блокуємо прокручування сторінки
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <header className={[styles.header, scrolled ? styles.scrolled : ''].filter(Boolean).join(' ')}>
      <div className={`container ${styles.inner}`}>
        <a href="#top" className={styles.brand} onClick={() => setMenuOpen(false)}>
          <span className={styles.monogram} aria-hidden="true">
            {person.initials}
          </span>
          <span className={styles.brandText}>
            <strong>{person.fullName}</strong>
            <small>{person.role}</small>
          </span>
        </a>

        <nav className={styles.nav} aria-label="Основна навігація">
          {nav.map((item) => (
            <a key={item.id} href={`#${item.id}`} className={styles.navLink}>
              {item.label}
            </a>
          ))}
        </nav>

        <a href="#contact" className={`btn btn--primary ${styles.cta}`}>
          Записатися
        </a>

        <button
          type="button"
          className={styles.burger}
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? 'Закрити меню' : 'Відкрити меню'}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <div
        id="mobile-menu"
        className={[styles.mobileMenu, menuOpen ? styles.mobileMenuOpen : '']
          .filter(Boolean)
          .join(' ')}
        hidden={!menuOpen}
      >
        <nav aria-label="Мобільна навігація">
          {nav.map((item) => (
            <a key={item.id} href={`#${item.id}`} onClick={() => setMenuOpen(false)}>
              {item.label}
            </a>
          ))}
        </nav>
        <a
          href="#contact"
          className="btn btn--primary"
          onClick={() => setMenuOpen(false)}
        >
          Записатися на зустріч
        </a>
      </div>
    </header>
  )
}
