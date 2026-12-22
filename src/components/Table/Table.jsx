import { Search } from "lucide-react";
import styles from "./Table.module.css";

function Table(props) {
    
    const keys = Object.keys(props.data[0]);

    return (
        <div className={styles.body}>

          


            <table className={styles.table}>
                <thead>
                    <tr className={styles.search}>
                        {keys.map((key) => (
                            <th key={key}>
                                <input />
                            </th>
                        ))}
                            

                    </tr>
                    <tr>
                        {keys.map((key) => (
                            <th key={key}>{key}</th>
                        ))}
                            <th>acoes</th>

                    </tr>
                </thead>
                <tbody>
                    {props.data.map((item) => (
                        <tr key={item[keys[0]]}>
                            {keys.map((key) => (
                                <td key={key}>{item[key]}</td>
                            ))}
                            <td>acoes</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}

export default Table