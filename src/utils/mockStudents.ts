// src/utils/mockStudents.ts
export type MockStudent = {
    id: string;
    fullName: string;
    email: string;
    dept: string;
    year: number;
    rpBalance: number;
    impactPoints: number;
};

export const mockStudents: MockStudent[] = [
    {
        id: "stu_001",
        fullName: "Kishore CJ",
        email: "kishore.cj@bitsathy.ac.in",
        dept: "ISE",
        year: 3,
        rpBalance: 0,
        impactPoints: 0,
    },
    {
        id: "stu_002",
        fullName: "Kishore CJ",
        email: "kishore.mech@bitsathy.ac.in",
        dept: "MECH",
        year: 2,
        rpBalance: 0,
        impactPoints: 0,
    },
];
