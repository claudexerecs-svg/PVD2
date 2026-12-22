import styles from "./Produtos.module.css";
import Header from "../../components/Header/Header";
import Shortcuts from "../../components/Shortcuts/Shortcuts";
import Table from "../../components/Table/Table";
import { produtos } from "../../database/produtos";



function Produtos(props) {


    return (
        <div className={styles.body}>
            <Header title={"Produtos"} desc={"Ultima atualização as 20:32"} />
            <div className={styles.main}>
                <Table data={produtos}/>
            </div>
            <Shortcuts />
        </div>
    )
}

export default Produtos