export type Settings = {
  has_core_value: boolean;
  has_exceptional: boolean;
  appraisal_settings: {
    objective_is_required: boolean;
    objective_comment_is_required: boolean;
    core_value_is_required: boolean;
  };
};

export type Appraisal = {
  id: string;
  title: string;
  status: 'pending' | 'completed';
  objective: [
    {
      id: string;
      value: number;
      comment: string;
      title: string;
      description: string;
    },
  ];
  core_value: [
    {
      id: string;
      value: string;
      comment: string;
      title: string;
      description: string;
    },
  ];
  exceptional: [
    {
      id: string;
      value: any;
      title: string;
      description: string;
    },
  ];
  remark: string,
};
