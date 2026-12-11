import { NavLink, Navigate, Route, Routes } from 'react-router';
import styles from './App.module.css';
import { Ingredientes } from './catalog/Ingredientes.tsx';
import { Platos } from './catalog/Platos.tsx';

export function App() {
  return (
    <>
      <header className={styles.header}>
        <div className={styles.bar}>
          <span className={styles.appName}>Menú familiar</span>
          <nav aria-label="Secciones">
            <NavLink className={styles.section} to="/platos">
              Platos
            </NavLink>
          </nav>
        </div>
      </header>
      <main className={styles.main}>
        <Routes>
          <Route path="/platos" element={<Platos />} />
          <Route path="/ingredientes" element={<Ingredientes />} />
          <Route path="*" element={<Navigate to="/platos" replace />} />
        </Routes>
      </main>
    </>
  );
}
