import { useCallback, useMemo, useState } from 'react';
import ReactFlow, { Background, Controls, MiniMap } from 'reactflow';
import 'reactflow/dist/style.css';
import { LayoutGrid, Plus, Sparkles } from 'lucide-react';
import { AreaNode, CenterNode, GoalNode } from '../components/map/Bubbles';
import Inspector from '../components/map/Inspector';
import { Field, Modal } from '../components/ui/Primitives';
import { CENTER_LABEL } from '../data/seed';
import { PALETTE, withAlpha } from '../lib/color';
import { CENTER_SIZE, areaAngle, fanPositions, goalSize, polar } from '../lib/layout';

const nodeTypes = { center: CenterNode, area: AreaNode, goal: GoalNode };

function buildGraph(data, summary, showScores) {
  const scoreByArea = new Map(summary.areas.map((stat) => [stat.area.id, stat.score]));

  const nodes = [
    {
      id: 'center',
      type: 'center',
      position: { x: -CENTER_SIZE / 2, y: -CENTER_SIZE / 2 },
      data: { label: CENTER_LABEL, size: CENTER_SIZE, score: summary.lifeScore },
      draggable: false,
      selectable: false,
    },
  ];
  const edges = [];

  data.areas.forEach((area) => {
    nodes.push({
      id: area.id,
      type: 'area',
      position: { x: area.x - area.size / 2, y: area.y - area.size / 2 },
      data: {
        label: area.title,
        color: area.color,
        size: area.size,
        score: scoreByArea.get(area.id) ?? 0,
        showScore: showScores,
      },
    });
    edges.push({
      id: `e-center-${area.id}`,
      source: 'center',
      target: area.id,
      type: 'straight',
      style: { stroke: withAlpha(area.color, 0.55), strokeWidth: 2 },
    });
  });

  const areaById = new Map(data.areas.map((area) => [area.id, area]));

  data.goals.forEach((goal) => {
    const area = areaById.get(goal.areaId);
    if (!area) return;
    const size = goalSize(goal.title);
    nodes.push({
      id: goal.id,
      type: 'goal',
      position: { x: goal.x - size / 2, y: goal.y - size / 2 },
      data: {
        label: goal.title,
        color: area.color,
        size,
        status: goal.status,
        progress: goal.progress,
        showProgress: showScores,
      },
    });
    edges.push({
      id: `e-${area.id}-${goal.id}`,
      source: area.id,
      target: goal.id,
      type: 'straight',
      style: { stroke: withAlpha(area.color, 0.4), strokeWidth: 1.5 },
    });
  });

  return { nodes, edges };
}

/** Розкладає сфери по колу, а цілі — віялом назовні від своєї сфери. */
function autoLayout(data, actions) {
  const areas = data.areas.slice().sort((a, b) => (a.sortIndex ?? 0) - (b.sortIndex ?? 0));
  const radius = 340 + Math.max(0, areas.length - 8) * 26;

  areas.forEach((area, index) => {
    const angle = areaAngle(index, areas.length);
    const center = polar(angle, radius);
    actions.updateArea(area.id, { x: Math.round(center.x), y: Math.round(center.y) });

    const goals = data.goals.filter((goal) => goal.areaId === area.id);
    const positions = fanPositions({
      center,
      angleDeg: angle,
      areaSize: area.size,
      titles: goals.map((goal) => goal.title),
    });

    goals.forEach((goal, goalIndex) => actions.updateGoal(goal.id, positions[goalIndex]));
  });
}

export default function LifeMap({ data, summary, actions, selection, onSelectionChange }) {
  const [showScores, setShowScores] = useState(true);
  const [areaDraft, setAreaDraft] = useState(null);

  const graph = useMemo(() => buildGraph(data, summary, showScores), [data, summary, showScores]);

  // Позиції під час перетягування живуть окремо; у дані пишемо лише після відпускання.
  const [dragPositions, setDragPositions] = useState({});

  const onNodesChange = useCallback((changes) => {
    const moves = changes.filter((change) => change.type === 'position' && change.position);
    if (!moves.length) return;
    setDragPositions((current) => ({
      ...current,
      ...Object.fromEntries(moves.map((move) => [move.id, move.position])),
    }));
  }, []);

  const onNodeDragStop = useCallback(
    (_event, node) => {
      const size = node.data.size;
      actions.moveNode(node.type, node.id, node.position.x + size / 2, node.position.y + size / 2);
      setDragPositions((current) => {
        const next = { ...current };
        delete next[node.id];
        return next;
      });
    },
    [actions],
  );

  const onNodeClick = useCallback(
    (_event, node) => {
      if (node.type === 'center') return;
      onSelectionChange({ kind: node.type, id: node.id });
    },
    [onSelectionChange],
  );

  const nodes = useMemo(
    () =>
      graph.nodes.map((node) => ({
        ...node,
        position: dragPositions[node.id] ?? node.position,
        selected: node.id === selection?.id,
      })),
    [graph.nodes, dragPositions, selection],
  );

  return (
    <div className="map-wrap">
      <div className="map-toolbar">
        <button
          type="button"
          className="btn btn-sm btn-primary"
          onClick={() => setAreaDraft({ title: '', color: PALETTE[Math.floor(Math.random() * PALETTE.length)] })}
        >
          <Plus size={15} /> Сфера
        </button>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => autoLayout(data, actions)}>
          <LayoutGrid size={15} /> Автоукладка
        </button>
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          data-active={showScores}
          onClick={() => setShowScores((value) => !value)}
        >
          <Sparkles size={15} /> {showScores ? 'Сховати бали' : 'Показати бали'}
        </button>
      </div>

      <ReactFlow
        nodes={nodes}
        edges={graph.edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onNodeDragStop={onNodeDragStop}
        onNodeClick={onNodeClick}
        onPaneClick={() => onSelectionChange(null)}
        minZoom={0.25}
        maxZoom={1.6}
        fitView
        fitViewOptions={{ padding: 0.16 }}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={22} size={1.4} color="#dfe3ea" />
        <Controls showInteractive={false} />
        <MiniMap
          pannable
          zoomable
          nodeColor={(node) => node.data?.color ?? '#c7cdd6'}
          maskColor="rgba(240, 242, 245, 0.72)"
          style={{ borderRadius: 12, border: '1px solid var(--border)' }}
        />
      </ReactFlow>

      <div className="map-legend">
        <strong style={{ color: 'var(--text)' }}>Карта життя</strong>
        <span>Велика бульбашка — сфера, маленька — ціль.</span>
        <span>Клік — деталі й редагування, перетягування — своя композиція.</span>
      </div>

      {selection && (
        <Inspector
          selection={selection}
          data={data}
          summary={summary}
          actions={actions}
          onSelect={onSelectionChange}
          onClose={() => onSelectionChange(null)}
        />
      )}

      {areaDraft && (
        <Modal
          title="Нова сфера життя"
          onClose={() => setAreaDraft(null)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setAreaDraft(null)}>
                Скасувати
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!areaDraft.title.trim()}
                onClick={() => {
                  const total = data.areas.length + 1;
                  const center = polar(areaAngle(data.areas.length, total), 340 + Math.max(0, total - 8) * 26);
                  const created = actions.addArea({
                    title: areaDraft.title.trim(),
                    color: areaDraft.color,
                    x: Math.round(center.x),
                    y: Math.round(center.y),
                  });
                  setAreaDraft(null);
                  onSelectionChange({ kind: 'area', id: created.id });
                }}
              >
                Створити
              </button>
            </>
          }
        >
          <Field label="Назва" hint="Новий рядок — перенос тексту в бульбашці">
            <textarea
              className="textarea"
              autoFocus
              style={{ minHeight: 62 }}
              value={areaDraft.title}
              onChange={(event) => setAreaDraft((draft) => ({ ...draft, title: event.target.value }))}
            />
          </Field>
          <Field label="Колір">
            <div className="color-swatches">
              {PALETTE.map((color) => (
                <button
                  key={color}
                  type="button"
                  style={{ background: color }}
                  data-active={color === areaDraft.color}
                  onClick={() => setAreaDraft((draft) => ({ ...draft, color }))}
                  aria-label={color}
                />
              ))}
            </div>
          </Field>
        </Modal>
      )}
    </div>
  );
}
