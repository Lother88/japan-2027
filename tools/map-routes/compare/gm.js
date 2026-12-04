async () => {
  for (let i = 0; i < 30; i++) {
    const txt = document.body.innerText
    const a = txt.indexOf('Copiar enlace')
    if (a >= 0) {
      const rest = txt.slice(a + 13)
      const end = rest.search(/Todas las rutas|¡Nuevo!|Iniciar sesión/)
      const block = (end > 0 ? rest.slice(0, end) : rest.slice(0, 600)).split('\n').map((s) => s.trim()).filter(Boolean)
      if (block.some((l) => /\d+ (min|h)/.test(l))) return block.filter((l) => !/^(Detalles|Vista previa)$/.test(l)).join(' | ')
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  return 'NO DATA: ' + document.body.innerText.slice(0, 400)
}
