export const teamsPolicy = (policy: string) => {
  if (policy == '0') {
    return {
      title: 'teams',
      access: false,
      resources: [],
      link: [],
    };
  }
  if (policy == '1') {
    return {
      title: 'teams',
      access: true,
      resources: ['Manage'],
      link: ['/dashboard/team/manage'],
    };
  }

  if (policy == '2') {
    return {
      title: 'teams',
      access: true,
      resources: ['Manage', 'Create'],
      link: ['/dashboard/team/manage', 'dashboard/team/create'],
    };
  }
};

export const jobsPolicy = (policy: string) => {
  if (policy == '0') {
    return {
      title: 'jobs',
      access: false,
      resources: [],
      link: [],
    };
  }
  if (policy == '1') {
    return {
      title: 'jobs',
      access: true,
      resources: ['Manage'],
      link: ['/dashboard/jobs/show'],
    };
  }

  if (policy == '2') {
    return {
      title: 'jobs',
      access: true,
      resources: ['Manage', 'Create'],
      link: ['/dashboard/jobs/show', '/dashboard/jobs/create'],
    };
  }
};

export const productsPolicy = (policy: string) => {
  if (policy == '0') {
    return {
      title: 'products',
      access: false,
      resources: [],
      link: [],
    };
  }
  if (policy == '1') {
    return {
      title: 'products',
      access: true,
      resources: ['Manage'],
      link: ['/dashboard/product/show'],
    };
  }

  if (policy == '2') {
    return {
      title: 'products',
      access: true,
      resources: ['Manage', 'Create'],
      link: ['/dashboard/product/show', '/dashboard/product/create'],
    };
  }
};

// Interview experiences are moderated (approve/reject/feature), not created
// from the dashboard, so there's no 'Create' tier — just no access or Manage.
export const interviewExperiencePolicy = (policy: string) => {
  if (policy == '1') {
    return {
      title: 'interviewExperience',
      access: true,
      resources: ['Manage'],
      link: ['/dashboard/interview-experience'],
    };
  }

  return {
    title: 'interviewExperience',
    access: false,
    resources: [],
    link: [],
  };
};

// Feedback and sponsor approvals are review-only features, so like
// interview experiences they have just two levels: no access or Manage.
// Their positions in the policy array are fixed: 5 = feedback,
// 6 = sponsorApprovals (see accessControl.ts).
export const feedbackPolicy = (policy: string) => {
  const access = policy == '1';
  return {
    title: 'feedback',
    access,
    resources: access ? ['Manage'] : [],
    link: access ? ['/dashboard/feedback'] : [],
  };
};

export const sponsorApprovalsPolicy = (policy: string) => {
  const access = policy == '1';
  return {
    title: 'sponsorApprovals',
    access,
    resources: access ? ['Manage'] : [],
    link: access ? ['/dashboard/sponsor-approvals'] : [],
  };
};

export const newslettersPolicy = (policy: string) => {
  if (policy == '0') {
    return {
      title: 'newsletters',
      access: false,
      resources: [],
      link: [],
    };
  }
  if (policy == '1') {
    return {
      title: 'newsletters',
      access: true,
      resources: ['Manage'],
      link: ['/published'],
    };
  }

  if (policy == '2') {
    return {
      title: 'newsletters',
      access: true,
      resources: ['Manage', 'Create'],
      link: ['/published', '/dashboard/newsletter'],
    };
  }
};
