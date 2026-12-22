import styles from "./Button1.module.css";


function Button1(props) {
   
    return (
        <button onClick={(e)=>{
            e.stopPropagation()
            props.click(props.item)

        }} className={styles.body}>
            <h1>{props.text}</h1>
        </button>
    )
}

export default Button1