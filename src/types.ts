export type Profile={id:string;display_name:string;active:boolean}
export type Course={id:string;title:string;description:string;published:boolean}
export type Lesson={id:string;course_id:string;title:string;position:number;published:boolean}
export type Progress={user_id:string;lesson_id:string;completed:boolean}
export type Enrollment={user_id:string;course_id:string;granted_at:string;expires_at:string|null;revoked_at:string|null}
export type Student={id:string;email:string|null;display_name:string;active:boolean;confirmed:boolean;provisioned:boolean}
export type Audit={id:string;action:string;target_id:string|null;created_at:string;details:Record<string,unknown>}
export type OwnerData={students:Student[];courses:Course[];lessons:Lesson[];enrollments:Enrollment[];audit:Audit[];limited:boolean}
