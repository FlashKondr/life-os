import { Handle, Position } from 'reactflow';
import { readableText, tint } from '../../lib/color';

const centerHandleStyle = { left: '50%', top: '50%', transform: 'translate(-50%, -50%)' };

function Handles() {
  return (
    <>
      <Handle type="target" position={Position.Top} style={centerHandleStyle} isConnectable={false} />
      <Handle type="source" position={Position.Bottom} style={centerHandleStyle} isConnectable={false} />
    </>
  );
}

export function CenterNode({ data }) {
  return (
    <div
      className="bubble bubble-center"
      style={{ width: data.size, height: data.size, borderRadius: '50%' }}
    >
      <Handles />
      <div>
        <div>{data.label}</div>
        <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 500, marginTop: 4 }}>
          індекс {data.score}/100
        </div>
      </div>
    </div>
  );
}

export function AreaNode({ data, selected }) {
  const fontSize = Math.max(13, Math.min(19, data.size / 11));
  return (
    <div
      className="bubble bubble-area"
      data-selected={selected}
      style={{
        width: data.size,
        height: data.size,
        background: data.color,
        color: readableText(data.color),
        fontSize,
      }}
    >
      <Handles />
      <span className="bubble-ring" />
      <span style={{ paddingBottom: data.showScore ? 14 : 0 }}>{data.label}</span>
      {data.showScore && <span className="bubble-score">{data.score}</span>}
    </div>
  );
}

export function GoalNode({ data, selected }) {
  const background = tint(data.color, data.status === 'done' ? 0.78 : 0.62);
  return (
    <div
      className="bubble bubble-goal"
      data-selected={selected}
      style={{
        width: data.size,
        height: data.size,
        background,
        color: readableText(background),
        opacity: data.status === 'paused' ? 0.65 : 1,
      }}
    >
      <Handles />
      <span className="bubble-ring" />
      <span>
        {data.status === 'done' ? '✓ ' : ''}
        {data.label}
        {data.showProgress && (
          <span style={{ display: 'block', fontSize: 11, opacity: 0.75, marginTop: 3 }}>{data.progress}%</span>
        )}
      </span>
    </div>
  );
}
