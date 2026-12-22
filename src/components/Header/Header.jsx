import styles from "./Header.module.css";


function Header(props) {
   
    return (
        <div className={styles.body}>
            <h1>{props.title}</h1>
            <p>{props.desc}</p>
        </div>
    )
}

export default Header