import express, { Request, Response } from 'express';
import { Settings, Appraisal } from './settingsTypes';
import { randomUUID } from 'crypto';

const app = express();
const PORT = 3000;

app.use(express.json());

const rb = () => Math.random() < 0.5;

const generateSettings = (): Settings => ({
  has_core_value: rb(),
  has_exceptional: rb(),
  appraisal_settings: {
    objective_is_required: rb(),
    objective_comment_is_required: rb(),
    core_value_is_required: rb(),
  },
});

let appraisal: Appraisal = {
  id: 'appraisal-1',
  title: 'Annual Performance Appraisal 2025',
  status: 'pending',
  objective: [
    {
      id: 'obj-1',
      title: 'Improve system reliability',
      description: 'Reduce production incidents by 30% through proactive monitoring and code quality improvements.',
      value: 0,
      comment: '',
    },
    {
      id: 'obj-2',
      title: 'Deliver Q3 product milestones',
      description: 'Complete all assigned features and ship them to production by end of Q3.',
      value: 0,
      comment: '',
    },
  ] as unknown as Appraisal['objective'],
  core_value: [
    {
      id: 'cv-1',
      title: 'Collaboration',
      description: 'Actively works with cross-functional teams and shares knowledge freely.',
      value: '',
      comment: '',
    },
    {
      id: 'cv-2',
      title: 'Ownership',
      description: 'Takes full responsibility for outcomes and follows through on commitments.',
      value: '',
      comment: '',
    },
  ] as unknown as Appraisal['core_value'],
  exceptional: [] as unknown as Appraisal['exceptional'],
  remark: '',
};

const findAppraisal = (id: string | string[], res: Response): Appraisal | null => {
  if (appraisal.id !== id) {
    res.status(404).json({ error: 'Appraisal not found' });
    return null;
  }
  return appraisal;
};

let currentSettings: Settings = generateSettings();

// Settings
app.get('/api/v1/settings', (_req: Request, res: Response) => {
  currentSettings = generateSettings();
  res.json(currentSettings);
});

// Get appraisal
app.get('/api/v1/appraisals/:id', (req: Request, res: Response) => {
  const found = findAppraisal(req.params.id, res);
  if (found) res.json(found);
});

// Update objective value/comment
app.patch('/api/v1/appraisals/:id/objectives/:objectiveId', (req: Request, res: Response) => {
  const found = findAppraisal(req.params.id, res);
  if (!found) return;

  const objectives = found.objective as unknown as Array<Appraisal['objective'][0]>;
  const obj = objectives.find(o => o.id === (req.params.objectiveId as string));
  if (!obj) {
    res.status(404).json({ error: 'Objective not found' });
    return;
  }

  const { value, comment } = req.body;
  if (value !== undefined) obj.value = value;
  if (comment !== undefined) obj.comment = comment;

  res.json(found);
});

// Update core value value/comment
app.patch('/api/v1/appraisals/:id/core-values/:coreValueId', (req: Request, res: Response) => {
  const found = findAppraisal(req.params.id, res);
  if (!found) return;

  const coreValues = found.core_value as unknown as Array<Appraisal['core_value'][0]>;
  const cv = coreValues.find(c => c.id === (req.params.coreValueId as string));
  if (!cv) {
    res.status(404).json({ error: 'Core value not found' });
    return;
  }

  const { value, comment } = req.body;
  if (value !== undefined) cv.value = value;
  if (comment !== undefined) cv.comment = comment;

  res.json(found);
});

// List exceptional achievements
app.get('/api/v1/appraisals/:id/exceptional', (req: Request, res: Response) => {
  const found = findAppraisal(req.params.id, res);
  if (found) res.json(found.exceptional);
});

// Create exceptional achievement
app.post('/api/v1/appraisals/:id/exceptional', (req: Request, res: Response) => {
  const found = findAppraisal(req.params.id, res);
  if (!found) return;

  const { title, description, value } = req.body;
  const newItem = { id: randomUUID(), title, description, value };
  (found.exceptional as unknown as typeof newItem[]).push(newItem);

  res.status(201).json(newItem);
});

// Update exceptional achievement
app.patch('/api/v1/appraisals/:id/exceptional/:exceptionalId', (req: Request, res: Response) => {
  const found = findAppraisal(req.params.id, res);
  if (!found) return;

  const exceptionalItems = found.exceptional as unknown as Array<Appraisal['exceptional'][0]>;
  const item = exceptionalItems.find(e => e.id === (req.params.exceptionalId as string));
  if (!item) {
    res.status(404).json({ error: 'Exceptional achievement not found' });
    return;
  }

  const { title, description, value } = req.body;
  if (title !== undefined) item.title = title;
  if (description !== undefined) item.description = description;
  if (value !== undefined) item.value = value;

  res.json(item);
});

// Delete exceptional achievement
app.delete('/api/v1/appraisals/:id/exceptional/:exceptionalId', (req: Request, res: Response) => {
  const found = findAppraisal(req.params.id, res);
  if (!found) return;

  const exceptionalItems = found.exceptional as unknown as Array<Appraisal['exceptional'][0]>;
  const index = exceptionalItems.findIndex(e => e.id === (req.params.exceptionalId as string));
  if (index === -1) {
    res.status(404).json({ error: 'Exceptional achievement not found' });
    return;
  }

  exceptionalItems.splice(index, 1);
  res.status(204).send();
});

// Submit appraisal
app.post('/api/v1/appraisals/:id/submit', (req: Request, res: Response) => {
  const found = findAppraisal(req.params.id, res);
  if (!found) return;

  if (found.status === 'completed') {
    res.status(409).json({ error: 'Appraisal has already been submitted' });
    return;
  }

  const settings = currentSettings;
  const errors: string[] = [];

  const objectives = found.objective as unknown as Array<Appraisal['objective'][0]>;
  const coreValues = found.core_value as unknown as Array<Appraisal['core_value'][0]>;

  if (settings.appraisal_settings.objective_is_required) {
    objectives.forEach(o => {
      if (!(o.value > 0)) errors.push(`Objective "${o.title}" requires a value greater than 0`);
    });
  }

  if (settings.appraisal_settings.objective_comment_is_required) {
    objectives.forEach(o => {
      if (!o.comment?.trim()) errors.push(`Objective "${o.title}" requires a comment`);
    });
  }

  if (settings.has_core_value && settings.appraisal_settings.core_value_is_required) {
    coreValues.forEach(cv => {
      if (!cv.value?.trim()) errors.push(`Core value "${cv.title}" requires a value`);
    });
  }

  if (!found.remark?.trim()) {
    errors.push('Remark is required before submission');
  }

  if (errors.length > 0) {
    res.status(400).json({ errors, settings_used: settings });
    return;
  }

  found.status = 'completed';
  res.json(found);
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
