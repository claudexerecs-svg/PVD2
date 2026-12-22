import styles from "./IconButton.module.css";
import {Home,Plus,Minus,Trash,X} from "lucide-react";


function IconButton(props) {
   
    return (
        <button onClick={()=>props.click(props.item)} className={styles.body}>

            {props.icon == 'home' ? 
                <Home size={props.size} />
                
            : props.icon == 'plus' ? 
                <Plus size={props.size} />
            
            : props.icon == 'minus' ? 
                <Minus size={props.size} />

            : props.icon == 'trash' ? 
                <Trash size={props.size} />

            : props.icon == 'x' ? 
                <X size={props.size} />
            
            : null}
        </button>
    )
}

export default IconButton