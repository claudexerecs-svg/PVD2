import { produtos } from "./produtos.js"
import {Users} from "./Users.js"

export function CheckUser(name,pass) {
    if (
        Users[name] &&
        Users[name].password == pass
    ) {
       return true 
    }
    return false
}

export function GetTable(table) {
    if(table=='produtos') return produtos
}