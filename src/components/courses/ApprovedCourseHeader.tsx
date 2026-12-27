import Link from "next/link";
import { ApprovedCourseArt } from "./approved-course-art";
export function ApprovedCourseHeader({title,backHref,backLabel}:{title:string;backHref:string;backLabel:string}) {
 return <header className="cl-header"><Link href={backHref} className="cl-back" aria-label={backLabel}><ApprovedCourseArt name="back"/></Link><h1>{title}</h1><span className="cl-head-space"/></header>;
}
