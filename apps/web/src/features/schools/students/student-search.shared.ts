export function escapeIlikePattern(raw: string): string {
  return raw.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

export type StudentSearchHit = {
  id: string;
  studentNumber: string;
  firstName: string;
  lastName: string;
  photoUrl: string | null;
  status: string;
};

export type StudentAttendanceSummary = {
  present: number;
  absent: number;
  late: number;
  total: number;
};

export type StudentExamResultLine = {
  examinationName: string;
  subjectName: string;
  marksObtained: number | null;
  maxMarks: number;
  gradeLabel: string | null;
  remarks: string | null;
};

export type StudentSearchDetail = {
  student: StudentSearchHit & {
    dateOfBirth: string | null;
    gender: string | null;
  };
  classLabel: string;
  enrolmentStatus: string | null;
  attendance: StudentAttendanceSummary;
  examResults: StudentExamResultLine[];
  teacherRemarks: Array<{
    examinationName: string;
    subjectName: string;
    remarks: string;
  }>;
  profileHref: string;
};

export type StudentSearchSuggestResponse = {
  ok: true;
  results: StudentSearchHit[];
};

export type StudentSearchDetailResponse = {
  ok: true;
  detail: StudentSearchDetail;
};
