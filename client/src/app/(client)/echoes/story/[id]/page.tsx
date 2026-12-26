'use client';
import { useParams } from 'next/navigation';
import { EchoExperience } from '@/components/experience/EchoExperience';
export default function Story(){const {id}=useParams<{id:string}>();return <EchoExperience storyId={id}/>;}
