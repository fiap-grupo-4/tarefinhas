import styles from './home-screen.module.css';

export function HomeScreen() {
  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <p className={styles.eyebrow}>Fundação · M0</p>
        <h1>Tarefinhas</h1>
        <p>A rotina da família, no ritmo de cada um.</p>
      </section>
    </main>
  );
}
