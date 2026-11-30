const categoryRules = [
  { category: 'Damaged Roads', department: 'Public Works Department', keywords: ['pothole', 'potholes', 'broken road', 'damaged road', 'road problem', 'kharab sadak', 'road damage', 'ರಸ್ತೆ ಸಮಸ್ಯೆ', 'ರಸ್ತೆ ಹಾಳಾಗಿದೆ', 'ರಸ್ತೆಯಲ್ಲಿ ಗುಂಡಿ', 'ರಸ್ತೆ ಒಡೆದಿದೆ', 'ರಸ್ತೆ ಕೆಟ್ಟಿದೆ', 'ಗುಂಡಿ'] },
  { category: 'Water Supply', department: 'Water Board', keywords: ['no water', 'water shortage', 'pipe leak', 'leakage', 'paani nahi aa raha', 'water supply problem', 'ನೀರು ಬರುತ್ತಿಲ್ಲ', 'ನೀರು ಇಲ್ಲ', 'ನೀರಿನ ಕೊರತೆ', 'ನೀರಿನ ಪೂರೈಕೆ ಸಮಸ್ಯೆ', 'ಪೈಪ್ ಸೋರಿಕೆ'] },
  { category: 'Garbage', department: 'Sanitation Department', keywords: ['garbage', 'kachra', 'trash', 'waste', 'overflowing garbage', 'garbage collection', 'civic waste', 'ಕಸ', 'ತ್ಯಾಜ್ಯ'] },
  { category: 'Blocked Drains', department: 'Drainage Department', keywords: ['blocked drain', 'drain blockage', 'gutter', 'naali band', 'sewage', 'drainage problem', 'naali', 'drain', 'ಚರಂಡಿ ಮುಚ್ಚಿದೆ', 'ಚರಂಡಿ ಸಮಸ್ಯೆ', 'ಒಳಚರಂಡಿ', 'ಚರಂಡಿ'] },
  { category: 'Streetlights', department: 'Electricity Board', keywords: ['street light', 'streetlight', 'dark street', 'light kharab', 'street lamp not working', 'street lamp', 'lamp', 'ಬೀದಿ ದೀಪ', 'ಬೀದಿ ದೀಪ ಕೆಲಸ ಮಾಡುತ್ತಿಲ್ಲ'] },
];

export function normalizeText(text = '') {
  return text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}

export function extractLocation(text = '') {
  const cleaned = text.trim();
  const nearMatch = cleaned.match(/(?:near|nearby|around|at|पास|ke paas)\s+([^,.]{2,80}?)(?=\s+(?:for|since|because|from|mein|गली|area|ward)|[,.]|$)/i);
  if (nearMatch) {
    return nearMatch[1]
      .replace(/^(?:a|the|our)\s+/i, '')
      .replace(/\b(?:ward|area)\s*$/i, '')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 120);
  }

  const kannadaNearMatch = cleaned.match(/(?:^|[\s,])([^,.]{2,60}?)\s+(?:ಹತ್ತಿರ|ಸಮೀಪ)(?=[\s,.]|$)/);
  if (kannadaNearMatch) return kannadaNearMatch[1].trim().slice(0, 120);

  const wardMatch = cleaned.match(/(?:ward(?:\s+number)?|ವಾರ್ಡ್)\s*([\p{L}\p{N}-]+)/iu);
  if (wardMatch) return `Ward ${wardMatch[1]}`;

  const landmarkMatch = cleaned.match(/\b([A-Z][A-Za-z0-9]*(?:\s+[A-Z][A-Za-z0-9]*){0,3}\s+(?:Chowk|Road|Nagar|Colony|Circle|Market))\b/);
  if (landmarkMatch) return landmarkMatch[1].trim();

  return '';
}

export function classifyComplaint(description = '') {
  const text = normalizeText(description);
  if (!text) return { category: 'Unclear', department: 'Unassigned', location: '', confidence: 0, missingFields: ['category', 'location'] };

  const matches = categoryRules.map(rule => {
    const hits = rule.keywords.filter(keyword => text.includes(normalizeText(keyword))).length;
    return { ...rule, hits, confidence: hits ? Math.min(0.96, 0.68 + hits * 0.1) : 0 };
  }).filter(match => match.hits > 0).sort((a, b) => b.hits - a.hits);

  if (!matches.length) {
    const location = extractLocation(description);
    return {
      category: 'Unclear',
      department: 'Unassigned',
      location,
      confidence: 0.1,
      missingFields: location ? ['category'] : ['category', 'location'],
    };
  }

  const best = matches[0];
  const location = extractLocation(description);
  return {
    category: best.category,
    department: best.department,
    location,
    confidence: best.confidence,
    missingFields: location ? [] : ['location'],
  };
}
