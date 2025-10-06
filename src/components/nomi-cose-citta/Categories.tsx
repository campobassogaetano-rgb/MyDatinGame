"use client";

import { useState } from 'react';

const categoryPresets = {
    classico: [
        { id: 'nome', title: '👤 NOME', placeholder: 'Nome di persona...' },
        { id: 'cosa', title: '🏠 COSA', placeholder: 'Oggetto o cosa...' },
        { id: 'citta', title: '🏙️ CITTÀ', placeholder: 'Città o luogo...' },
        { id: 'animale', title: '🐾 ANIMALE', placeholder: 'Animale...' }
    ],
    completo: [
        { id: 'nome', title: '👤 NOME', placeholder: 'Nome di persona...' },
        { id: 'cosa', title: '🏠 COSA', placeholder: 'Oggetto o cosa...' },
        { id: 'citta', title: '🏙️ CITTÀ', placeholder: 'Città o luogo...' },
        { id: 'mestiere', title: '👷 MESTIERE', placeholder: 'Professione...' },
        { id: 'colore', title: '🎨 COLORE', placeholder: 'Colore...' },
        { id: 'frutto', title: '🍎 FRUTTO', placeholder: 'Frutto...' },
        { id: 'animale', title: '🐾 ANIMALE', placeholder: 'Animale...' },
        { id: 'vip', title: '⭐ VIP', placeholder: 'Cantante/Attore...' }
    ],
};

export default function Categories({ letter }) {
    const [activePreset, setActivePreset] = useState('classico');
    const [customCategories, setCustomCategories] = useState([]);
    const [categories, setCategories] = useState(categoryPresets.classico);

    const handlePresetChange = (preset) => {
        setActivePreset(preset);
        if (preset === 'personalizzato') {
            setCategories(customCategories);
        } else {
            setCategories(categoryPresets[preset]);
        }
    };
    
    const handleAddCustomCategory = (e) => {
        if (e.key === 'Enter' && e.target.value.trim()) {
            const newCategory = {
                id: 'custom_' + Date.now(),
                title: '📝 ' + e.target.value.trim().toUpperCase(),
                placeholder: e.target.value.trim() + '...'
            };
            const updatedCustom = [...customCategories, newCategory];
            setCustomCategories(updatedCustom);
            if(activePreset === 'personalizzato') {
                setCategories(updatedCustom);
            }
            e.target.value = '';
        }
    };

    return (
        <div className="categories-container">
            <div className="categories-header">
                <h3 style={{ margin: 0, color: '#2c2c54' }}>📝 Categorie (Lettera: {letter})</h3>
                <div className="categories-selector">
                    <div className={`category-preset ${activePreset === 'classico' ? 'active' : ''}`} onClick={() => handlePresetChange('classico')}>Classico</div>
                    <div className={`category-preset ${activePreset === 'completo' ? 'active' : ''}`} onClick={() => handlePresetChange('completo')}>Completo</div>
                    <div className={`category-preset ${activePreset === 'personalizzato' ? 'active' : ''}`} onClick={() => handlePresetChange('personalizzato')}>Custom</div>
                </div>
            </div>

            <div className="categories-grid">
                {categories.map(cat => (
                    <div key={cat.id} className="category-card">
                        <div className="category-title">{cat.title}</div>
                        <input type="text" className="category-input" placeholder={cat.placeholder} />
                    </div>
                ))}
            </div>

            {activePreset === 'personalizzato' && (
                <input type="text" className="custom-category-input" style={{display: 'block'}} placeholder="Aggiungi categoria e premi Invio..." onKeyPress={handleAddCustomCategory} />
            )}
        </div>
    );
}
