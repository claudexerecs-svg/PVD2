import styles from "./Home.module.css";
import Nav from "../Nav/Nav";
import Caixa from "../Caixa/Caixa";
import { useState } from "react";
import Produtos from "../Produtos/Produtos";









function Home() {
    const [screen,setScreen] = useState('home');


    return (
        <div className={styles.body}>
            <Nav setScreen={setScreen} />

            {screen == 'home' ? 
                <Caixa />
            : screen == 'produtos' ? 
                <Produtos />
            : null}
            
        </div>
    )
}

export default Home