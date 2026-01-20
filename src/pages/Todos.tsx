import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

interface Todo {
  id: string;
  title: string;
}

export const Todos: React.FC = () => {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function getTodos() {
      try {
        const { data, error } = await supabase.from('todos').select();
        if (error) {
          console.error('Error fetching todos:', error);
          return;
        }
        if (data && data.length > 0) {
          setTodos(data as Todo[]);
        }
      } catch (err) {
        console.error('Failed to fetch todos:', err);
      } finally {
        setLoading(false);
      }
    }

    getTodos();
  }, []);

  if (loading) return <div className="card p-4">Loading todos...</div>;

  return (
    <div className="card p-4">
      <h2 className="text-lg font-semibold text-slate-900 mb-4">Todos from Supabase</h2>
      {todos.length === 0 ? (
        <p className="text-slate-500">No todos found. Create a "todos" table in Supabase first.</p>
      ) : (
        <ul className="space-y-2">
          {todos.map((todo) => (
            <li key={todo.id} className="flex items-center gap-2 p-2 border border-slate-200 rounded">
              <span>{todo.title}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
