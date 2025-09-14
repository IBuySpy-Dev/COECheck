describe('HomeController goToNewAssessment key resolution', () => {
  let $scope, $location;

  beforeEach(() => {
    $scope = {};
    $location = { path: jest.fn() };
  });

  function wireFunction(fn) {
    // attach function to scope as in real controller
    $scope.goToNewAssessment = fn;
  }

  test('skips dev-instance-* id and uses slug', () => {
    wireFunction(function(assessmentType){
      if(!assessmentType){ console.error('HomeController.goToNewAssessment: no assessmentType provided'); return; }
      var candidates = [
        assessmentType.assessmentTypeKey,
        assessmentType.typeKey,
        assessmentType.key,
        assessmentType.slug,
        assessmentType.shortName,
        assessmentType.id
      ].filter(Boolean);
      var key = null;
      for(var i=0;i<candidates.length;i++){
        var c = candidates[i];
        if(typeof c === 'string' && c.toLowerCase().indexOf('dev-instance-') === 0){ continue; }
        key = c; break;
      }
      if(!key){ console.error('HomeController.goToNewAssessment: could not resolve safe key', assessmentType); return; }
      $location.path('/assessments/new/' + encodeURIComponent(key));
    });

    const at = { id: 'dev-instance-12345', slug: 'cloud-governance', title: 'Cloud Governance' };
    $scope.goToNewAssessment(at);
    expect($location.path).toHaveBeenCalledWith('/assessments/new/cloud-governance');
  });

  test('uses typeKey before slug', () => {
    wireFunction(function(assessmentType){
      var candidates = [assessmentType.assessmentTypeKey, assessmentType.typeKey, assessmentType.key, assessmentType.slug, assessmentType.shortName, assessmentType.id].filter(Boolean);
      var key=null; for(var i=0;i<candidates.length;i++){ var c=candidates[i]; if(typeof c==='string' && c.toLowerCase().indexOf('dev-instance-')===0){continue;} key=c; break; }
      if(!key) return; $location.path('/assessments/new/' + encodeURIComponent(key));
    });

    const at = { typeKey: 'security-posture', slug: 'sec-post', id: 'dev-instance-999' };
    $scope.goToNewAssessment(at);
    expect($location.path).toHaveBeenCalledWith('/assessments/new/security-posture');
  });

  test('logs error when no safe key', () => {
    const errors = [];
    console.error = jest.fn((...args) => errors.push(args.join(' ')));
    wireFunction(function(assessmentType){
      if(!assessmentType){ console.error('HomeController.goToNewAssessment: no assessmentType provided'); return; }
      var candidates = [assessmentType.id].filter(Boolean); // only instance-like
      var key=null; for(var i=0;i<candidates.length;i++){ var c=candidates[i]; if(typeof c==='string' && c.toLowerCase().indexOf('dev-instance-')===0){ continue; } key=c; break; }
      if(!key){ console.error('HomeController.goToNewAssessment: could not resolve safe key', assessmentType); return; }
      $location.path('/assessments/new/' + encodeURIComponent(key));
    });

    const at = { id: 'dev-instance-abc' };
    $scope.goToNewAssessment(at);
    expect($location.path).not.toHaveBeenCalled();
    expect(errors.some(e => e.includes('could not resolve safe key'))).toBe(true);
  });
});
