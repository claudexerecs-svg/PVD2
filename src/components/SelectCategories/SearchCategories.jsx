import { useState } from "react";
import styles from "./SearchCategories.module.css";
import { GetTable } from "../../database/database";

function SearchCategories(props) {
    const lista = GetTable('produtos');
    const categories = [...new Set(lista.map((item) => item.categoria))];

    const [categoria, setCategoria] = useState(categories[0]);

    const listaDaCategoria = lista.filter((item) => item.categoria === categoria);

    return (
        <div className={styles.body}>
            <header>
                {categories.map((cat) => (
                    <button
                        className={`${styles.itemCat} ${cat === categoria ? styles.ativo : ""}`}
                        key={cat}
                        onClick={() => setCategoria(cat)}
                    >
                        <p>{cat}</p>
                    </button>
                ))}
            </header>
            <div className={styles.grid}>
                {listaDaCategoria.map((item) => (
                    <button key={item.codigo} onClick={() => props.select(item)}>
                        <h1>{item.nome}</h1>
                        <h2>R$ {item.valor.toFixed(2)}</h2>
                    </button>
                ))}
            </div>
        </div>
    );
}

export default SearchCategories;