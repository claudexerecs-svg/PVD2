import { useState } from "react";
import styles from "./SearchSelect.module.css";
import { GetTable } from "../../database/database";


function SearchSelect(props) {
    const lista = GetTable('produtos');
    const [value,setValue] = useState("");
    const [filter,setFilter] = useState([]);

    

    function atualizarLista(inp) {
        setValue(inp);
        const termo = inp.trim().toLowerCase();

        setFilter(
            lista.filter((item) =>
                Object.values(item).join(" ").toLowerCase().includes(termo)
            )
        );
    }

    //atualizarLista("a");



    return (
        
        <div className={styles.body}>
            <div className={styles.inputBox}>
                <input placeholder={props.placeholder}
                    value={value}
                    onChange={(e) => atualizarLista(e.target.value.trim())}
                />
            </div>
            {value !== "" && filter.length>0 ? 
                <div className={styles.lista}>
                    {filter.map((item)=>(
                      <button className={styles.button} key={item.codigo} onClick={() => props.select(item)}>
                        <p>{item.codigo}</p>
                        <p>{item.nome}</p>
                        <p>R$ {item.valor}</p>
                      </button>  
                    ))}
                </div> 
            : null}

        </div>
    )
}

export default SearchSelect;