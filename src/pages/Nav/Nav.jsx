import styles from './Nav.module.css';
import IconButtton from '../../components/IconButton/IconButton';

function Nav(props) {
    return (
        <div className={styles.body}>
            <IconButtton icon='home' click={props.setScreen} size={40} item={'home'}/>
            <IconButtton icon='plus' click={props.setScreen} size={40} item={'produtos'}/>
        </div>
    )
}

export default Nav