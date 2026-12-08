'use client'

import { isValidElement, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'

type Box = { x: number; y: number; w: number; h: number }

const gap = 22
const columns = 3
const colW = 473
const boardWidth = columns * colW + (columns - 1) * gap
const minH = 180
const storageKey = 'bicho-admin-layout-3'

const preferredHeight: Record<string, number> = {
  conversas: 210,
  loja: 210,
  agenda: 210,
  capacidade: 280,
  expediente: 560,
  clientes: 460,
  servicos: 640,
  bloqueios: 520,
}

function blockId(child: ReactNode) {
  if (!isValidElement(child)) return null
  const id = (child.props as { 'data-block'?: string })['data-block']
  return id ?? null
}

function place(ids: string[]) {
  const y = Array.from({ length: columns }, () => 0)
  const boxes: Record<string, Box> = {}
  ids.forEach((id, index) => {
    const col = index % columns
    const h = preferredHeight[id] ?? 320
    boxes[id] = { x: col * (colW + gap), y: y[col], w: colW, h }
    y[col] += h + gap
  })
  return boxes
}

function columnOf(x: number) {
  return Math.min(columns - 1, Math.max(0, Math.round(x / (colW + gap))))
}

function heightsOf(boxes: Record<string, Box>, ids: string[]) {
  const heights: Record<string, number> = {}
  for (const id of ids) heights[id] = Math.max(minH, boxes[id]?.h ?? preferredHeight[id] ?? 320)
  return heights
}

function columnsFrom(boxes: Record<string, Box>, ids: string[]) {
  const cols: string[][] = Array.from({ length: columns }, () => [])
  const known = ids.filter((id) => boxes[id])
  known.sort((left, right) => {
    const column = columnOf(boxes[left].x) - columnOf(boxes[right].x)
    if (column !== 0) return column
    return boxes[left].y - boxes[right].y
  })
  for (const id of known) cols[columnOf(boxes[id].x)].push(id)
  for (const id of ids) {
    if (!boxes[id]) cols[0].push(id)
  }
  return cols
}

function pack(cols: string[][], heights: Record<string, number>) {
  const next: Record<string, Box> = {}
  cols.forEach((list, col) => {
    let y = 0
    for (const id of list) {
      const h = heights[id] ?? preferredHeight[id] ?? 320
      next[id] = { x: col * (colW + gap), y, w: colW, h }
      y += h + gap
    }
  })
  return next
}

function settle(boxes: Record<string, Box>, ids: string[]) {
  return pack(columnsFrom(boxes, ids), heightsOf(boxes, ids))
}

function readSaved(ids: string[]) {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return null
    const saved = JSON.parse(raw) as { boxes?: Record<string, Box> }
    if (!saved.boxes) return null
    const boxes: Record<string, Box> = {}
    for (const [id, box] of Object.entries(saved.boxes)) {
      if (!box) continue
      boxes[id] = {
        x: Math.min(Math.max(0, box.x), boardWidth - colW),
        y: Math.max(0, box.y),
        w: colW,
        h: Math.max(minH, box.h),
      }
    }
    const fallback = place(ids)
    let bottom = Math.max(0, ...Object.values(boxes).map((box) => box.y + box.h))
    for (const id of ids) {
      if (boxes[id]) continue
      boxes[id] = fallback[id] ?? { x: 0, y: bottom + gap, w: colW, h: 320 }
      bottom += (boxes[id]?.h ?? 320) + gap
    }
    return boxes
  } catch {
    return null
  }
}

export function AdminCanvas({ children }: { children: ReactNode }) {
  const items = (Array.isArray(children) ? children : [children]).filter(isValidElement)
  const ids = items.map(blockId).filter((id): id is string => Boolean(id))
  const board = useRef<HTMLDivElement>(null)
  const boxesRef = useRef<Record<string, Box>>({})
  const [boxes, setBoxes] = useState<Record<string, Box>>({})
  const [free, setFree] = useState(false)
  const [ready, setReady] = useState(false)
  const [dragging, setDragging] = useState<string | null>(null)

  function commit(next: Record<string, Box>) {
    boxesRef.current = next
    setBoxes(next)
  }

  const idKey = ids.join('|')
  const idsRef = useRef(ids)
  idsRef.current = ids

  useEffect(() => {
    const query = window.matchMedia('(max-width: 1510px)')
    const apply = () => {
      setFree(!query.matches)
      const idsNow = idsRef.current
      commit(settle(readSaved(idsNow) ?? place(idsNow), idsNow))
      setReady(true)
    }
    apply()
    query.addEventListener('change', apply)
    return () => query.removeEventListener('change', apply)
  }, [idKey])

  function save(next: Record<string, Box>) {
    localStorage.setItem(storageKey, JSON.stringify({ boxes: next }))
  }

  function track(event: ReactPointerEvent, onMove: (dx: number, dy: number) => void, onDone: () => void) {
    event.preventDefault()
    event.stopPropagation()
    const startX = event.clientX
    const startY = event.clientY
    const move = (pointer: PointerEvent) => onMove(pointer.clientX - startX, pointer.clientY - startY)
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      onDone()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  function moveBlock(id: string, event: ReactPointerEvent) {
    const start = boxesRef.current
    if (!start[id]) return
    const idsNow = idsRef.current
    const heights = heightsOf(start, idsNow)
    const rect = board.current?.getBoundingClientRect()
    const boardLeft = rect?.left ?? 0
    const boardTop = rect?.top ?? 0
    setDragging(id)
    track(
      event,
      (dx, dy) => {
        const pointerX = event.clientX + dx - boardLeft
        const pointerY = event.clientY + dy - boardTop
        const col = Math.min(columns - 1, Math.max(0, Math.floor(pointerX / (colW + gap))))
        const cols = columnsFrom(start, idsNow).map((list) => list.filter((item) => item !== id))
        const column = cols[col]
        let index = column.length
        let y = 0
        for (let cursor = 0; cursor < column.length; cursor += 1) {
          const height = heights[column[cursor]] ?? 320
          if (pointerY < y + height / 2) {
            index = cursor
            break
          }
          y += height + gap
        }
        column.splice(index, 0, id)
        commit(pack(cols, heights))
      },
      () => {
        setDragging(null)
        save(boxesRef.current)
      },
    )
  }

  function resizeBlock(id: string, event: ReactPointerEvent) {
    const start = boxesRef.current
    if (!start[id]) return
    const idsNow = idsRef.current
    const cols = columnsFrom(start, idsNow)
    const heights = heightsOf(start, idsNow)
    const originH = heights[id] ?? minH
    track(
      event,
      (_dx, dy) => {
        heights[id] = Math.max(minH, originH + dy)
        commit(pack(cols, heights))
      },
      () => save(boxesRef.current),
    )
  }

  function reset() {
    const next = place(ids)
    commit(next)
    localStorage.removeItem(storageKey)
  }

  const height = Math.max(480, ...Object.values(boxes).map((box) => box.y + box.h)) + 28

  return (
    <div className="admin-layout">
      {free && ready ? (
        <button className="secondary-button admin-reset" type="button" onClick={reset}>
          Restaurar blocos
        </button>
      ) : null}
    <div
      className={free && ready ? 'admin-board admin-canvas is-free' : 'admin-board admin-canvas'}
      ref={board}
      style={free && ready ? { width: boardWidth, height } : undefined}
    >
      {items.map((child) => {
        const id = blockId(child)
        const box = id ? boxes[id] : undefined
        if (!id || !box) return <div key={id ?? 'bloco'}>{child}</div>
        return (
          <div
            className={dragging === id ? 'admin-block is-dragging' : 'admin-block'}
            key={id}
            style={free && ready ? { left: box.x, top: box.y, width: box.w, height: box.h } : undefined}
          >
            <button className="admin-grip" type="button" aria-label={`Mover ${id}`} onPointerDown={(event) => moveBlock(id, event)}>
              Mover
            </button>
            <div className="admin-block-body">{child}</div>
            <button
              className="admin-resize"
              type="button"
              aria-label={`Redimensionar ${id}`}
              onPointerDown={(event) => resizeBlock(id, event)}
            />
          </div>
        )
      })}
    </div>
    </div>
  )
}
