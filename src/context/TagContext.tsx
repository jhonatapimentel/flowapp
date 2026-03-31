import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Tag {
  id: string;
  name: string;
  color: string;
  isDefault: boolean;
}

interface TagContextType {
  tags: Tag[];
  isLoading: boolean;
  addTag: (tag: Omit<Tag, 'id' | 'isDefault'>) => Promise<void>;
  updateTag: (id: string, data: Partial<Omit<Tag, 'id' | 'isDefault'>>) => Promise<void>;
  deleteTag: (id: string) => Promise<void>;
  getTagsByIds: (ids: string[]) => Tag[];
}

const STORAGE_KEY = '@flow_tags';
const INIT_KEY = '@flow_tags_initialized';

const DEFAULT_TAGS: Omit<Tag, 'id'>[] = [
  { name: 'tag.food', color: '#4CAF50', isDefault: true },
  { name: 'tag.transport', color: '#2196F3', isDefault: true },
  { name: 'tag.leisure', color: '#9C27B0', isDefault: true },
  { name: 'tag.health', color: '#F44336', isDefault: true },
  { name: 'tag.housing', color: '#FF9800', isDefault: true },
  { name: 'tag.education', color: '#00BCD4', isDefault: true },
  { name: 'tag.shopping', color: '#E91E63', isDefault: true },
  { name: 'tag.work', color: '#607D8B', isDefault: true },
];

const TagContext = createContext<TagContextType>({
  tags: [],
  isLoading: true,
  addTag: async () => {},
  updateTag: async () => {},
  deleteTag: async () => {},
  getTagsByIds: () => [],
});

export function TagProvider({ children }: { children: React.ReactNode }) {
  const [tags, setTags] = useState<Tag[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadTags();
  }, []);

  async function loadTags() {
    try {
      const initialized = await AsyncStorage.getItem(INIT_KEY);
      if (!initialized) {
        const seeded: Tag[] = DEFAULT_TAGS.map((t, i) => ({
          ...t,
          id: (Date.now() + i).toString(),
        }));
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        await AsyncStorage.setItem(INIT_KEY, 'true');
        setTags(seeded);
      } else {
        const data = await AsyncStorage.getItem(STORAGE_KEY);
        if (data) setTags(JSON.parse(data));
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function persist(updated: Tag[]) {
    setTags(updated);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }

  async function addTag(tag: Omit<Tag, 'id' | 'isDefault'>) {
    const newTag: Tag = { ...tag, id: Date.now().toString(), isDefault: false };
    await persist([...tags, newTag]);
  }

  async function updateTag(id: string, data: Partial<Omit<Tag, 'id' | 'isDefault'>>) {
    await persist(tags.map((t) => (t.id === id ? { ...t, ...data } : t)));
  }

  async function deleteTag(id: string) {
    const tag = tags.find((t) => t.id === id);
    if (tag?.isDefault) return;
    await persist(tags.filter((t) => t.id !== id));
  }

  function getTagsByIds(ids: string[]): Tag[] {
    return tags.filter((t) => ids.includes(t.id));
  }

  return (
    <TagContext.Provider value={{ tags, isLoading, addTag, updateTag, deleteTag, getTagsByIds }}>
      {children}
    </TagContext.Provider>
  );
}

export function useTags() {
  return useContext(TagContext);
}
