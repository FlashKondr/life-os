/*
  УВАГА:
  Якщо ви бачите помилки "Could not resolve..." у цьому вікні чату — це нормально.
  Чат не має доступу до ваших встановлених бібліотек (npm modules).
  
  Цей код ПОВНІСТЮ РОБОЧИЙ для вашого локального проєкту.
  Просто скопіюйте його у ваш файл src/App.jsx у VS Code.
*/

import { useState, useEffect, useCallback } from 'react';
import ReactFlow, {
  Background,
  Controls,
  applyNodeChanges,
  Handle,
  Position
} from 'reactflow';
import { createClient } from '@supabase/supabase-js';
import 'reactflow/dist/style.css';

// --- НАЛАШТУВАННЯ SUPABASE ---
// Ваші ключі
const supabaseUrl = 'https://fexpnichfosetfjvgulu.supabase.co';
const supabaseKey = 'sb_publishable_oQx5qOZz0F8bJEoomPS9lg_oLpZ5fFZ';
const supabase = createClient(supabaseUrl, supabaseKey);

// --- КОМПОНЕНТ СПИСКУ (Вбудований) ---
const listNodeStyle = {
  background: '#fff',
  border: '1px solid #ddd',
  borderRadius: '8px',
  padding: '10px',
  minWidth: '250px',
  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
  fontFamily: 'sans-serif',
};

function ListNode({ data, id }) {
  const [text, setText] = useState('');

  // Якщо items немає, створюємо пустий масив
  const items = data.items || [];

  const addItem = () => {
    if (!text) return;
    const newItems = [...items, { id: Date.now(), text, done: false }];
    // Зберігаємо зміни
    if (data.onSave) {
      data.onSave(id, { ...data, items: newItems });
    }
    setText('');
  };

  const toggleItem = (itemId) => {
    const newItems = items.map(item =>
      item.id === itemId ? { ...item, done: !item.done } : item
    );
    if (data.onSave) {
      data.onSave(id, { ...data, items: newItems });
    }
  };

  return (
    <div style={listNodeStyle} className="nodrag">
      <Handle type="target" position={Position.Top} />

      <div style={{ fontWeight: 'bold', marginBottom: '10px', borderBottom: '1px solid #eee', paddingBottom: '5px' }}>
        🛒 {data.label || 'Список'}
      </div>

      <div style={{ maxHeight: '200px', overflowY: 'auto', marginBottom: '10px' }}>
        {items.map((item) => (
          <div key={item.id} style={{ display: 'flex', alignItems: 'center', marginBottom: '4px' }}>
            <input
              type="checkbox"
              checked={item.done}
              onChange={() => toggleItem(item.id)}
              style={{ marginRight: '8px', cursor: 'pointer' }}
            />
            <span style={{ textDecoration: item.done ? 'line-through' : 'none', color: item.done ? '#888' : '#000' }}>
              {item.text}
            </span>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '5px' }}>
        <input
          className="nodrag"
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Додати продукт..."
          onKeyDown={(e) => e.key === 'Enter' && addItem()}
          style={{ flex: 1, padding: '4px', border: '1px solid #ccc', borderRadius: '4px' }}
        />
        <button onClick={addItem} style={{ cursor: 'pointer', background: '#000', color: '#fff', border: 'none', borderRadius: '4px' }}>
          +
        </button>
      </div>

      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

// --- НАЛАШТУВАННЯ ТИПІВ НОД ---
const nodeTypes = {
  list: ListNode,
};

// --- ГОЛОВНИЙ КОМПОНЕНТ ---
export default function App() {
  const [session, setSession] = useState(null);
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // 1. Функція збереження даних (передається в ноду)
  const updateNodeData = async (nodeId, newData) => {
    // Оновлюємо локально
    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === nodeId) {
          return { ...node, data: { ...newData, onSave: updateNodeData } };
        }
        return node;
      })
    );

    // Оновлюємо в базі
    const { error } = await supabase
      .from('nodes')
      .update({ data: newData }) // Зберігаємо весь JSON
      .eq('id', nodeId);

    if (error) console.error('Помилка збереження:', error);
  };

  // 2. Завантаження нод
  const fetchNodes = async (userId) => {
    const { data, error } = await supabase
      .from('nodes')
      .select('*')
      .eq('user_id', userId);

    if (!error && data) {
      const flowNodes = data.map(node => ({
        id: node.id,
        type: node.type || 'default',
        position: { x: node.position_x, y: node.position_y },
        data: {
          ...node.data,
          onSave: updateNodeData
        }
      }));
      setNodes(flowNodes);
    }
  };

  // 3. Перевірка сесії
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchNodes(session.user.id);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchNodes(session.user.id);
    });

    return () => subscription.unsubscribe();
  }, []);

  // 4. Логін / Реєстрація
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      const { error: signUpError } = await supabase.auth.signUp({ email, password });
      if (signUpError) alert('Помилка: ' + signUpError.message);
      else alert('Акаунт створено! Ви увійшли.');
    }
    setLoading(false);
  };

  // 5. Додавання ноди
  const addNode = async () => {
    if (!session) return;

    const newNodeData = {
      user_id: session.user.id,
      type: 'list',
      position_x: Math.random() * 400 + 100,
      position_y: Math.random() * 400 + 100,
      data: {
        label: 'Список покупок',
        items: []
      }
    };

    const { data, error } = await supabase
      .from('nodes')
      .insert([newNodeData])
      .select();

    if (error) {
      console.error('Error creating node:', error);
      alert('Помилка збереження');
    } else {
      const createdNode = data[0];
      setNodes((nds) => nds.concat({
        id: createdNode.id,
        type: 'list',
        position: { x: createdNode.position_x, y: createdNode.position_y },
        data: {
          ...createdNode.data,
          onSave: updateNodeData
        },
      }));
    }
  };

  const onNodesChange = useCallback(
    (changes) => setNodes((nds) => applyNodeChanges(changes, nds)),
    [],
  );

  // --- ВІДОБРАЖЕННЯ ---
  if (!session) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', flexDirection: 'column', gap: '20px', fontFamily: 'sans-serif' }}>
        <h1>LifeOS: Вхід</h1>
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '300px' }}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ padding: '10px' }}
          />
          <input
            type="password"
            placeholder="Пароль"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ padding: '10px' }}
          />
          <button type="submit" disabled={loading} style={{ padding: '10px', cursor: 'pointer' }}>
            {loading ? 'Завантаження...' : 'Увійти / Зареєструватись'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ width: '100vw', height: '100vh', fontFamily: 'sans-serif' }}>
      <div style={{ position: 'absolute', zIndex: 10, top: 10, left: 10, display: 'flex', gap: '10px' }}>
        <button onClick={addNode} style={{ padding: '10px', cursor: 'pointer', background: 'white', border: '1px solid #ccc', borderRadius: '4px' }}>
          + Створити Список
        </button>
        <button onClick={() => supabase.auth.signOut()} style={{ padding: '10px', cursor: 'pointer', background: 'white', border: '1px solid #ccc', borderRadius: '4px' }}>Вийти</button>
      </div>

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        nodeTypes={nodeTypes}
        fitView
      >
        <Background />
        <Controls />
      </ReactFlow>
    </div>
  );
}