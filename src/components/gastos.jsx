import { useEffect, useState, Fragment } from 'react'
import gastosService from '../services/gastos'
import { Scissors, Sprout, Wrench, Tractor, SprayCan, Droplets, Landmark, ClipboardList, Citrus } from 'lucide-react'
import './Style/cards.css'

// icono segun el tipo de operacion (poda, abonado, mantenimiento, tractor...)
const IconoTipo = ({ tipo }) => {
  const t = (tipo || '').toLowerCase()
  if (t.includes('poda')) return <Scissors />
  if (t.includes('abon')) return <Sprout />
  if (t.includes('manten')) return <Wrench />
  if (t.includes('tractor')) return <Tractor />
  if (t.includes('riego')) return <Droplets />
  return <ClipboardList />
}

const formatoEuro = (valor) => `${valor.toFixed(2)} €`

const colorGanancia = (valor) => ({ color: valor < 0 ? 'var(--persimmon)' : 'var(--grove)' })

// ingresos, gastos y ganancia (ingresos - gastos) de una parcela, una
// explotación o el total
const Balance = ({ ingresos, gastos, ganancia }) => (
  <div className="rentabilidad-resumen" style={{ flexWrap: 'wrap' }}>
    <span>Ingresos: {formatoEuro(ingresos)}</span>
    <span>Gastos: {formatoEuro(gastos)}</span>
    <strong style={colorGanancia(ganancia)}>Ganancia neta: {formatoEuro(ganancia)}</strong>
  </div>
)

const Gastos = () => {
  const anioActual = new Date().getFullYear()

  const [resumen, setResumen] = useState({ porExplotacion: [], porParcela: [] })
  const [campaña, setCampaña] = useState(anioActual.toString())
  const [parcelaAbierta, setParcelaAbierta] = useState(null)
  const [explotacionAbierta, setExplotacionAbierta] = useState(null)
  const [error, setError] = useState('')

  // pido al back el resumen ya calculado cada vez que cambia la campaña
  const cargar = () => {
    setError('')
    gastosService.getResumen(campaña)
      .then(data => setResumen(data))
      .catch(() => setError('Error al cargar los gastos'))
  }

  useEffect(() => { cargar() }, [campaña])

  const anios = [anioActual, anioActual - 1, anioActual - 2, anioActual - 3]

  const toggleParcela = (id) =>
    setParcelaAbierta(parcelaAbierta === id ? null : id)
  const toggleExplotacion = (nombre) =>
    setExplotacionAbierta(explotacionAbierta === nombre ? null : nombre)

  // agrupo las parcelas por explotacion para el desplegable de arriba
  const parcelasPorExplotacion = {}
  resumen.porParcela.forEach(p => {
    if (!parcelasPorExplotacion[p.explotacion]) parcelasPorExplotacion[p.explotacion] = []
    parcelasPorExplotacion[p.explotacion].push(p)
  })

  // totales de todas las explotaciones, a partir de lo que ya trae el back
  const sumar = (campo) => resumen.porExplotacion.reduce((acc, e) => acc + e[campo], 0)

  return (
    <div className="rentabilidad-contenedor">
      <div className="menuExplo">
        <div className="menu-button">
          <div className="filtro-explo">
            <div className="barra-select">
              <select value={campaña} onChange={(e) => setCampaña(e.target.value)}>
                <option value="todas">Todos los años</option>
                {anios.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
          </div>
        </div>
      </div>

      {error && <span className="mensaje-error">{error}</span>}

      {/* resumen por explotacion */}
      <h3 className="rentabilidad-titulo-seccion">Por Explotación</h3>

      {resumen.porExplotacion.map(explo => {
        const estaAbierta = explotacionAbierta === explo.nombre
        const parcelas = parcelasPorExplotacion[explo.nombre] || []
        return (
          <div key={explo.nombre} className="rentabilidad-card">
            <div className="rentabilidad-cabecera" onClick={() => toggleExplotacion(explo.nombre)}>
              <div className="rentabilidad-cabecera-izq">
                <img src="./explotaciones.svg" alt="explotacion" />
                <h4>{explo.nombre}</h4>
              </div>
              <div className="rentabilidad-cabecera-der">
                <span className="rentabilidad-coste" style={colorGanancia(explo.gananciaNeta)}>{formatoEuro(explo.gananciaNeta)}</span>
                <img src="./plus.png" alt="plus" />
              </div>
            </div>

            <Balance ingresos={explo.ingresos} gastos={explo.coste} ganancia={explo.gananciaNeta} />

            {estaAbierta && (
              <div className="rentabilidad-desplegable">
                {parcelas.map(p => (
                  <div key={p.id} className="rentabilidad-fila-parcela">
                    <span>{p.nombre}</span>
                    <span style={colorGanancia(p.gananciaNeta)}>{formatoEuro(p.gananciaNeta)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      })}

      {/* total agregado: suma de todas las explotaciones */}
      <h3 className="rentabilidad-titulo-seccion">Total explotaciones</h3>

      <div className="rentabilidad-card">
        <Balance ingresos={sumar('ingresos')} gastos={sumar('coste')} ganancia={sumar('gananciaNeta')} />
      </div>

      {/* desglose completo por parcela */}
      <h3 className="rentabilidad-titulo-seccion">Por Parcela</h3>

      {resumen.porParcela.map(parcela => {
        const estaAbierta = parcelaAbierta === parcela.id

        return (
          <div key={parcela.id} className="rentabilidad-card">
            <div className="rentabilidad-cabecera" onClick={() => toggleParcela(parcela.id)}>
              <div className="rentabilidad-cabecera-izq">
                <img src="./parcela.svg" alt="parcela" />
                <h4>{parcela.nombre}</h4>
              </div>
              <div className="rentabilidad-cabecera-der">
                <span className="rentabilidad-coste" style={colorGanancia(parcela.gananciaNeta)}>{formatoEuro(parcela.gananciaNeta)}</span>
                <img src="./plus.png" alt="plus" />
              </div>
            </div>

            <div className="rentabilidad-resumen">
              <span>{parcela.explotacion}</span>
              <span>{parcela.variedad}</span>
            </div>
            <Balance ingresos={parcela.ingresos} gastos={parcela.costeTotal} ganancia={parcela.gananciaNeta} />

            {estaAbierta && (
              <div className="rentabilidad-desplegable">
                <table className="tabla-operaciones">
                  <thead>
                    <tr>
                      <th>Concepto</th>
                      <th>Detalle</th>
                      <th>Horas</th>
                      <th>Litros</th>
                      <th>Importe</th>
                    </tr>
                  </thead>
                  <tbody>

                    {/* cosecha: los ingresos de los que se restan los gastos */}
                    {parcela.recolecciones.length === 0
                      ? (
                        <tr>
                          <td colSpan={5} style={{ fontStyle: 'italic', color: 'var(--c-texto-apagado)' }}>
                            Sin recolección registrada
                          </td>
                        </tr>
                      )
                      : parcela.recolecciones.map((r, i) => (
                        <tr key={`cosecha-${i}`}>
                          <td><span className="gasto-concepto"><Citrus /><span>Cosecha</span></span></td>
                          <td className="detalle-fechas">{r.fecha} · {r.kilos} kg × {r.precioKg} €/kg</td>
                          <td>—</td>
                          <td>—</td>
                          <td>{formatoEuro(r.importe)}</td>
                        </tr>
                      ))
                    }

                    <tr className="tabla-separador"><td colSpan={5}></td></tr>

                    {/* operaciones: una fila por cada operación individual (fecha, operario, horas, precio) */}
                    {parcela.operaciones.map(op => (
                      <Fragment key={op.tipo}>
                        {op.filas.map((f, i) => (
                          <tr key={`${op.tipo}-${i}`}>
                            <td style={{ fontWeight: i === 0 ? 600 : 400 }}>
                              {i === 0 && (
                                <span className="gasto-concepto">
                                  <IconoTipo tipo={op.tipo} />
                                  <span style={{ textTransform: 'capitalize' }}>{op.tipo}</span>
                                </span>
                              )}
                            </td>
                            <td className="detalle-fechas">{f.fecha} · {f.operario}{f.descripcion ? ` · ${f.descripcion}` : ''}</td>
                            <td>{f.horas.toFixed(1)} h</td>
                            <td>—</td>
                            <td>{f.precio.toFixed(2)} €</td>
                          </tr>
                        ))}
                        {/* material aplicado: en abonado sale del producto/dosis, en mantenimiento
                            (u otro tipo sin producto de almacén) es solo el coste escrito a mano */}
                        {op.materiales?.map((mat, j) => (
                          <tr key={`${op.tipo}-mat-${j}`} className="tabla-fila-material">
                            <td>{mat.nombre}</td>
                            <td>{mat.dosis != null ? `${mat.dosis} ${mat.unidad} · ` : ''}{mat.fecha}</td>
                            <td>—</td>
                            <td>—</td>
                            <td>{mat.coste.toFixed(2)} €</td>
                          </tr>
                        ))}
                      </Fragment>
                    ))}

                    <tr className="tabla-separador"><td colSpan={5}></td></tr>

                    {/* fumigaciones tractor con material debajo */}
                    {parcela.fumigacionesTractor.length === 0
                      ? (
                        <tr>
                          <td colSpan={5} style={{ fontStyle: 'italic', color: 'var(--c-texto-apagado)' }}>
                            Sin fumigaciones con tractor
                          </td>
                        </tr>
                      )
                      : parcela.fumigacionesTractor.map(fum => (
                        <Fragment key={`tractor-${fum.id}`}>
                          <tr>
                            <td><span className="gasto-concepto"><Tractor /><span>Tractor</span></span></td>
                            <td className="detalle-fechas">
                              {fum.fecha} · {fum.unidades} turbo{fum.unidades !== 1 ? 's' : ''}
                              {fum.hanegadas > 0 && ` · ${fum.hanegadas} han.`}
                              {fum.descripcion ? ` · ${fum.descripcion}` : ''}
                            </td>
                            <td>—</td>
                            <td>{fum.litros} L</td>
                            <td>{fum.precio.toFixed(2)} €</td>
                          </tr>
                          {fum.productos.map((prod, j) => (
                            <tr key={`prod-t-${fum.id}-${j}`} className="tabla-fila-material">
                              <td>{prod.nombre}</td>
                              <td>{prod.dosis} {prod.unidad}/turbo · {prod.cantidad} {prod.unidad}</td>
                              <td>—</td>
                              <td>—</td>
                              <td>{prod.coste.toFixed(2)} €</td>
                            </tr>
                          ))}
                          {/* coste de operación + todos sus productos, calculado en el back (fum.total) */}
                          <tr className="tabla-fila-subtotal">
                            <td colSpan={4}>Total</td>
                            <td>{fum.total.toFixed(2)} €</td>
                          </tr>
                        </Fragment>
                      ))
                    }

                    <tr className="tabla-separador"><td colSpan={5}></td></tr>

                    {/* fumigaciones mochila con material debajo */}
                    {parcela.fumigacionesMochila.length === 0
                      ? (
                        <tr>
                          <td colSpan={5} style={{ fontStyle: 'italic', color: 'var(--c-texto-apagado)' }}>
                            Sin fumigaciones con mochila
                          </td>
                        </tr>
                      )
                      : parcela.fumigacionesMochila.map(fum => (
                        <Fragment key={`mochila-${fum.id}`}>
                          <tr>
                            <td><span className="gasto-concepto"><SprayCan /><span>Mochila</span></span></td>
                            <td className="detalle-fechas">
                              {fum.fecha} · {fum.operario} · {fum.unidades} mochila{fum.unidades !== 1 ? 's' : ''}
                              {fum.descripcion ? ` · ${fum.descripcion}` : ''}
                            </td>
                            <td>{(fum.duracion_minutos / 60).toFixed(1)} h</td>
                            <td>{fum.litros} L</td>
                            <td>{fum.precio.toFixed(2)} €</td>
                          </tr>
                          {fum.productos.map((prod, j) => (
                            <tr key={`prod-m-${fum.id}-${j}`} className="tabla-fila-material">
                              <td>{prod.nombre}</td>
                              <td>{prod.dosis} {prod.unidad}/mochila · {prod.cantidad} {prod.unidad}</td>
                              <td>—</td>
                              <td>—</td>
                              <td>{prod.coste.toFixed(2)} €</td>
                            </tr>
                          ))}
                          {/* coste de operación + todos sus productos, calculado en el back (fum.total) */}
                          <tr className="tabla-fila-subtotal">
                            <td colSpan={4}>Total</td>
                            <td>{fum.total.toFixed(2)} €</td>
                          </tr>
                        </Fragment>
                      ))
                    }

                    {/* impuestos: se muestran aunque sean 0 para ver si faltan por rellenar */}
                    <tr className="tabla-separador"><td colSpan={5}></td></tr>
                    {[
                      { etiqueta: 'Contribución (municipal)', icono: <Landmark />, importe: parcela.impuestos.municipal },
                      { etiqueta: 'Cequiaje', icono: <Droplets />, importe: parcela.impuestos.cequiaje },
                    ].map(({ etiqueta, icono, importe }) => (
                      <tr key={etiqueta}>
                        <td><span className="gasto-concepto">{icono}<span>{etiqueta}</span></span></td>
                        <td>{parcela.impuestos.anios > 1 ? `Anual × ${parcela.impuestos.anios} años` : 'Anual'}</td>
                        <td>—</td>
                        <td>—</td>
                        <td>{formatoEuro(importe)}</td>
                      </tr>
                    ))}

                    {/* riego: una fila por cada riego a manta y por cada recibo mensual */}
                    <tr className="tabla-separador"><td colSpan={5}></td></tr>
                    {parcela.riego.length === 0
                      ? (
                        <tr>
                          <td colSpan={5} style={{ fontStyle: 'italic', color: 'var(--c-texto-apagado)' }}>
                            Sin riegos
                          </td>
                        </tr>
                      )
                      : parcela.riego.map((r, i) => (
                        <tr key={`riego-${i}`}>
                          <td><span className="gasto-concepto"><Droplets /><span>Riego · {r.concepto}</span></span></td>
                          <td className="detalle-fechas">
                            {r.concepto === 'manta'
                              ? `${r.fecha} · ${r.hanegadas} han. × ${r.precioHanegada} €/han.`
                              : `Recibo de ${r.fecha}`}
                          </td>
                          <td>—</td>
                          <td>—</td>
                          <td>{formatoEuro(r.importe)}</td>
                        </tr>
                      ))
                    }
                    {parcela.riego.length > 0 && (
                      <tr className="tabla-fila-subtotal">
                        <td colSpan={4}>Total riego</td>
                        <td>{formatoEuro(parcela.riegoTotal)}</td>
                      </tr>
                    )}

                    {/* total */}
                    <tr className="tabla-total">
                      <td colSpan={4}><strong>TOTAL GASTOS</strong></td>
                      <td><strong>{formatoEuro(parcela.costeTotal)}</strong></td>
                    </tr>
                    <tr className="tabla-total">
                      <td colSpan={4}><strong>TOTAL INGRESOS</strong></td>
                      <td><strong>{formatoEuro(parcela.ingresos)}</strong></td>
                    </tr>
                    <tr className="tabla-total">
                      <td colSpan={4}><strong>GANANCIA NETA (ingresos − gastos)</strong></td>
                      <td><strong style={colorGanancia(parcela.gananciaNeta)}>{formatoEuro(parcela.gananciaNeta)}</strong></td>
                    </tr>

                  </tbody>
                </table>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export default Gastos
