(function (root) {
  'use strict';

  function getExposureCategory(exposure) {
    if (exposure < 50) {
      return { label: 'Low Risk', className: 'risk-low', color: '#4ade80' };
    }
    if (exposure < 120) {
      return { label: 'Medium Risk', className: 'risk-medium', color: '#fbbf24' };
    }
    if (exposure < 200) {
      return { label: 'High Risk', className: 'risk-high', color: '#fb923c' };
    }
    return { label: 'Critical Risk', className: 'risk-critical', color: '#f87171' };
  }

  function calculateStepResult(terrain, alreadyVisited) {
    const info = root.Terrain.getTerrain(terrain.type);
    // Prevent farming score by pacing back and forth on visited safe tiles,
    // while still charging half exposure if backtracking over hazardous terrain
    let scoreChange = 0;
    let exposureChange = 0;

    if (!alreadyVisited) {
      scoreChange = info.scoreDelta;
      exposureChange = info.exposure;
    } else {
      scoreChange = info.scoreDelta < 0 ? Math.round(info.scoreDelta * 0.5) : 0;
      exposureChange = Math.round(info.exposure * 0.5);
    }

    return {
      scoreChange,
      exposureChange,
      hpDamage: info.hpDamage,
      staminaCost: info.staminaCost
    };
  }

  function calculateCompletionSummary(state, levelConfig) {
    const completionBonus = 500 + levelConfig.id * 150;
    const timeBonus = levelConfig.timeLimit > 0
      ? Math.max(0, Math.round(state.timeRemaining * 8))
      : 150;
    const lowExposureBonus = Math.max(0, Math.round((250 - state.exposure) * 2));
    const hpBonus = Math.round(state.hp * 3);

    const finalScore = Math.max(0, state.score + completionBonus + timeBonus + lowExposureBonus + hpBonus);
    const category = getExposureCategory(state.exposure);

    let rank = 'C';
    if (state.exposure <= 85 && state.hp >= 85) rank = 'S';
    else if (state.exposure <= 140 && state.hp >= 60) rank = 'A';
    else if (state.exposure <= 220) rank = 'B';

    return {
      baseScore: state.score,
      completionBonus,
      timeBonus,
      lowExposureBonus,
      hpBonus,
      finalScore,
      exposure: state.exposure,
      exposureCategory: category,
      elapsed: Math.round(state.elapsed),
      rank
    };
  }

  root.Scoring = {
    getExposureCategory,
    calculateStepResult,
    calculateCompletionSummary
  };
})((window.AvalancheRoute = window.AvalancheRoute || {}));
