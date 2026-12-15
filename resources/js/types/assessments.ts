export type Grade = 'BB' | 'MB' | 'BSH' | 'BSB';

export type Semester = 'one' | 'two';

export interface AssessmentStudent {
    id: number;
    name: string;
}

export interface AssessmentTemplateSummary {
    id: number;
    name: string;
}

export interface AssessmentIndicator {
    id: number;
    name: string;
    semesterOne: Grade | null;
    semesterTwo: Grade | null;
}

export interface AssessmentAspect {
    id: number;
    name: string;
    indicators: AssessmentIndicator[];
}

export interface AssessmentTemplate {
    id: number;
    name: string;
    aspects: AssessmentAspect[];
}

export interface AssessmentsIndexProps {
    students: AssessmentStudent[];
    templates: AssessmentTemplateSummary[];
    selectedStudent: number | null;
    selectedTemplate: AssessmentTemplate | null;
}

export interface AssessmentEntry {
    indicatorId: number;
    semester: Semester;
    value: Grade;
}

export interface IndicatorPayload {
    id: number | null;
    name: string;
}

export interface AspectPayload {
    id: number | null;
    name: string;
    indicators: IndicatorPayload[];
}

export interface TemplatePayload {
    name: string;
    aspects: AspectPayload[];
}
