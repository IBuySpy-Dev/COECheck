# Configurable Scoring System

## Overview
The COECheck assessment platform now supports configurable scoring systems to handle different assessment types with varying score scales and labels.

## Scoring Configuration Structure

Each assessment schema can include a `scoring` configuration object:

```json
{
  "version": 1,
  "scoring": {
    "type": "L0-L400",
    "scale": {
      "min": 0,
      "max": 400,
      "normalizeTo": 4,
      "divideBy": 100
    },
    "labels": {
      "0": "No Experience (L0)",
      "100": "Basic (L100)",
      "200": "Intermediate (L200)",
      "300": "Advanced (L300)",
      "400": "Expert (L400)"
    }
  },
  "values": {
    // ... assessment questions
  }
}
```

## Supported Scoring Types

### 1. L0-L400 Scale (Azure SE Skills)
- **Type**: `"L0-L400"`
- **Scale**: 0, 100, 200, 300, 400
- **Normalization**: Divides by 100 to get 0-4 range
- **Labels**: L0 (No Experience) through L400 (Expert)

### 2. L100-L400 Scale (Data SE Skills)
- **Type**: `"L100-L400"`
- **Scale**: 100, 200, 300, 400
- **Normalization**: Divides by 100 to get 1-4 range
- **Labels**: L100 (Basic) through L400 (Expert)

### 3. Traditional Scale (COE Check)
- **Type**: `"traditional"`
- **Scale**: 1, 2, 3, 4
- **Normalization**: No normalization needed
- **Labels**: Beginning, Developing, Defined, Optimized

## Configuration Properties

### `scoring.type`
String identifier for the scoring system type.

### `scoring.scale`
- **`min`**: Minimum score value
- **`max`**: Maximum score value  
- **`normalizeTo`**: Target range maximum for normalization
- **`divideBy`**: Division factor for normalization

### `scoring.labels`
Map of score values to display labels.

## Usage in Controllers

The `ScoringService` provides methods to:

1. **Get Scoring Config**: `getScoringConfig(assessmentTypeId)`
2. **Normalize Scores**: `normalizeScore(score, scoringConfig)`
3. **Get Score Labels**: `getScoreLabel(score, scoringConfig)`
4. **Calculate Normalized Averages**: `calculateNormalizedAverage(values, scoringConfig)`

## Implementation Details

### New Assessment Controller
- Uses `ScoringService` for dynamic score calculation
- Automatically normalizes scores based on assessment type
- Falls back to legacy calculation if scoring service fails

### Transform Score Filter
- Supports multiple scoring scales
- Uses assessment type ID for context-aware label display
- Maintains backward compatibility with legacy scores

### Scoring Service
- Caches scoring configurations for performance
- Provides fallback to default traditional scoring
- Handles async configuration loading

## Adding New Assessment Types

1. **Add scoring configuration to schema.json**:
```json
{
  "version": 1,
  "scoring": {
    "type": "your-type",
    "scale": {
      "min": 1,
      "max": 5,
      "normalizeTo": 4,
      "divideBy": 1.25
    },
    "labels": {
      "1": "Beginner",
      "2": "Intermediate", 
      "3": "Advanced",
      "4": "Expert",
      "5": "Master"
    }
  },
  "values": {
    // ... assessment questions
  }
}
```

2. **Update transform filter if needed** for special label handling

3. **Test with different score calculations**

## Backward Compatibility

- Existing assessments without scoring configuration use traditional 1-4 scale
- Legacy score calculations remain as fallback
- All existing assessment data continues to work

## Migration Notes

- Azure SE Skills assessments automatically normalize L0-L400 scores to 0-4 range
- Data SE Skills assessments normalize L100-L400 scores to 1-4 range  
- Traditional COE assessments remain unchanged
- Score display labels update automatically based on assessment type
