import fs from 'node:fs/promises';

const THRESHOLD = Number(process.env.DISEASE_CONFIDENCE_THRESHOLD || 0.7);

export function getDiseaseAiConfig() {
  const kindwise = Boolean(process.env.PLANT_HEALTH_API_KEY);
  const customUrl = Boolean(process.env.DISEASE_AI_URL);
  return {
    configured: kindwise || customUrl,
    provider: kindwise ? 'kindwise-plant-id' : customUrl ? 'custom-vision-api' : 'none',
    threshold: THRESHOLD
  };
}

export async function analyzePlantImage(filePath, mimeType) {
  const cfg = getDiseaseAiConfig();
  if (!cfg.configured) {
    return {
      configured: false,
      aiProvider: 'none',
      predictions: [],
      topLabel: '',
      topConfidence: 0,
      escalatedToOfficer: true,
      escalationReason: 'model-unconfigured',
      note: 'Image saved and routed for manual agriculture officer review. No automated disease model is configured.'
    };
  }

  try {
    const buf = await fs.readFile(filePath);
    if (cfg.provider === 'kindwise-plant-id') {
      const base64 = `data:${mimeType};base64,${buf.toString('base64')}`;
      const r = await fetch('https://crop.kindwise.com/api/v1/identification', {
        method: 'POST',
        headers: { 'Api-Key': process.env.PLANT_HEALTH_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ images: [base64], similar_images: false }),
        signal: AbortSignal.timeout(15000)
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.message || 'Kindwise API error');
      const suggestions = (j.result?.disease?.suggestions || j.result?.crop?.suggestions || []).slice(0, 5).map(s => ({
        label: s.name || 'Unknown',
        confidence: Number(s.probability || 0)
      }));
      const top = suggestions[0] || { label: '', confidence: 0 };
      const lowConf = top.confidence < THRESHOLD;
      return {
        configured: true,
        aiProvider: 'kindwise-plant-id',
        predictions: suggestions,
        topLabel: top.label,
        topConfidence: Math.round(top.confidence * 1000) / 10,
        escalatedToOfficer: lowConf,
        escalationReason: lowConf ? `low-confidence (<${Math.round(THRESHOLD * 100)}%)` : '',
        note: lowConf
          ? `Confidence (${Math.round(top.confidence * 100)}%) is below threshold — escalated to an agriculture officer.`
          : `Preliminary AI result: ${top.label} (${Math.round(top.confidence * 100)}%). Confirm before chemical treatment.`
      };
    }

    // Custom FastAPI / ONNX / PyTorch vision endpoint
    const fd = new FormData();
    fd.append('image', new Blob([buf], { type: mimeType }), 'leaf.jpg');
    const r = await fetch(process.env.DISEASE_AI_URL, { method: 'POST', body: fd, signal: AbortSignal.timeout(15000) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.detail || j.message || 'Custom vision model error');
    const predictions = (j.predictions || []).slice(0, 5);
    const top = predictions[0] || { label: '', confidence: 0 };
    const lowConf = Number(top.confidence || 0) < THRESHOLD;
    return {
      configured: true,
      aiProvider: 'custom-vision-api',
      predictions,
      topLabel: top.label,
      topConfidence: Math.round(Number(top.confidence || 0) * 1000) / 10,
      escalatedToOfficer: lowConf,
      escalationReason: lowConf ? `low-confidence (<${Math.round(THRESHOLD * 100)}%)` : '',
      note: lowConf
        ? 'Low-confidence AI result escalated automatically to an agriculture officer.'
        : `Preliminary AI result: ${top.label}. Verify with a local officer before treatment.`
    };
  } catch (err) {
    return {
      configured: true,
      aiProvider: cfg.provider,
      predictions: [],
      topLabel: '',
      topConfidence: 0,
      escalatedToOfficer: true,
      escalationReason: 'provider-error',
      note: `Vision provider failed (${err.message}); escalated for manual officer review.`
    };
  }
}
