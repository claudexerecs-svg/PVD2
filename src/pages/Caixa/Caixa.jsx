import styles from "./Caixa.module.css";
import Header from "../../components/Header/Header";
import Button1 from "../../components/Button1/Button1";
import Shortcuts from "../../components/Shortcuts/Shortcuts";
import SearchSelect from "../../components/SearchSelect/SearchSelect";
import SearchCategories from "../../components/SelectCategories/SearchCategories";
import IconButton from "../../components/IconButton/IconButton";
import { useState } from "react";


function Caixa(props) {

    const [listaPedido, setListaPedido] = useState([]);
    const [pagando, setPagando] = useState(false);
    const [valorDado,setValorDado] = useState(0);
    const [formaPagamento, setFormaPagamento] = useState("")
    const [buffer,setBuffer] = useState(false);

    const valorTotal = listaPedido.reduce((soma, p) => soma + p.valorTotal, 0);


    function adicionarPedido(item) {
        const existe = listaPedido.find((p) => p.codigo === item.codigo);
        if (existe) {
            setListaPedido(
                listaPedido.map((p) =>
                    p.codigo === item.codigo
                        ? { ...p, qtd: p.qtd + 1, valorTotal: (p.qtd + 1) * p.valor }
                        : p
                )
            );
        } else {
            setListaPedido([{ ...item, qtd: 1, valorTotal: item.valor }, ...listaPedido]);
        }
        // apague o cálculo que ficava aqui
    }


    function removerPedido(item) {
        // se só tem 1 unidade, tira o item da lista
        if (item.qtd <= 1) {
            excluirPedido(item);
            return;
        }

        setListaPedido(
            listaPedido.map((p) =>
                p.codigo === item.codigo
                    ? { ...p, qtd: p.qtd - 1, valorTotal: (p.qtd - 1) * p.valor }
                    : p
            )
        );
    }

    function excluirPedido(item) {
        setListaPedido(listaPedido.filter((p) => p.codigo !== item.codigo));
    }

    function abrirPagamento(a=0) {
        setPagando(true);
        setValorDado(valorTotal.toFixed(2))
    }

    function fecharPagamento(b=0) {
        setPagando(false);
        setFormaPagamento("")
    }

    function confirmarPagemnto() {
        fecharPagamento()
        setListaPedido([])
        alert('Pagamento Confirmato : fazer a impressao da nota');
    }



    return (
        <div className={styles.body}>

            {pagando == true ?
                <div className={styles.pagamento}>
                    <div className={styles.headerPg}>
                        <h1>Pagamento</h1>
                        <IconButton click={fecharPagamento} item={false} icon='x'/>
                    </div>

                    <div className={styles.valor}>
                        <p>Total</p>
                        <h1>R$ {valorTotal.toFixed(2)}</h1>
                    </div>

                    <div className={styles.forms}>
                        {['dinheiro','debito','credito','pix','refeicao'].map((item)=>(
                            <button className={formaPagamento == item ? styles.ativoPg : ''} key={item} onClick={()=>setFormaPagamento(item)}>{item}</button>
                        ))}
                    </div>
                    {formaPagamento != "" ?
                        <div className={styles.pagamentoInfo}>
                            {formaPagamento == 'dinheiro' ?
                            <>
                                <input value={valorDado} type='number' onChange={(e)=> setValorDado(e.target.value)}/>
                                <h2>Troco R${Math.max(0,valorDado - valorTotal).toFixed(2)}</h2>
                                </>
                            : null }
                            <Button1 text='Confirmar' click={confirmarPagemnto} />
                        </div>
                    : null}
                    </div> 
                : null}
       


            <Header title={"Caixa"} desc={"Aberto às 15:53 · Ana Oliveira"} />
            <div className={styles.main}>
                <div className={styles.search}>
                    <SearchSelect placeholder="Pequise o produto" select={adicionarPedido} />
                    <SearchCategories select={adicionarPedido} />

                </div>
                <div className={styles.pedido}>
                    <h1 className={styles.title}>Pedidos</h1>
                    <div className={styles.listaPedido}>
                        {listaPedido.map((item) => (
                            <div className={styles.itemPedido} key={item.codigo}>
                                <div className={styles.info}>
                                    <p><span>{item.qtd}x</span> - {item.nome}</p>
                                    <p className={styles.pvalue}>R$ {item.valorTotal.toFixed(2)}</p>
                                </div>
                                <div className={styles.detail}>
                                    <div>
                                        <IconButton click={adicionarPedido} item={item} size={35} icon='plus' />
                                        <IconButton click={removerPedido} item={item} size={35} icon='minus' />
                                    </div>
                                    <IconButton icon='trash' click={excluirPedido} size={35} item={item}/>
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className={styles.valor}>
                        <p>Total</p>
                        <h1>R$ {valorTotal.toFixed(2)}</h1>
                    </div>

                    {valorTotal != 0 ?
                        <Button1 click={abrirPagamento} item={false} text='Pagar' />
                    : null }
                </div>
            </div>
            <Shortcuts />
        </div>
    )
}

export default Caixa