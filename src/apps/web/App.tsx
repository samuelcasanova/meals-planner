import { NavLink, Navigate, Route, Routes } from 'react-router';
import styles from './App.module.css';
import { Ingredientes } from './catalog/Ingredientes.tsx';
import { MealForm } from './catalog/MealForm.tsx';
import { Platos } from './catalog/Platos.tsx';
import { MenuSemanal } from './planning/MenuSemanal.tsx';
import { Compra } from './shopping/Compra.tsx';

export function App() {
  return (
    <>
      <header className={styles.header}>
        <div className={styles.bar}>
          <span className={styles.appName}>Menú familiar</span>
          <nav aria-label="Secciones">
            <NavLink className={styles.section} to="/menu">
              Menú
            </NavLink>
            <NavLink className={styles.section} to="/compra">
              Compra
            </NavLink>
            <NavLink className={styles.section} to="/platos">
              Platos
            </NavLink>
          </nav>
        </div>
      </header>
      <main className={styles.main}>
        <Routes>
          <Route path="/menu" element={<MenuSemanal />} />
          <Route path="/compra" element={<Compra />} />
          <Route path="/platos" element={<Platos />} />
          <Route path="/platos/nuevo" element={<MealForm />} />
          <Route path="/platos/:id" element={<MealForm />} />
          <Route path="/ingredientes" element={<Ingredientes />} />
          <Route path="*" element={<Navigate to="/menu" replace />} />
        </Routes>
      </main>
    </>
  );
}
