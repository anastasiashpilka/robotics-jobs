import {
  Html,
  Head,
  Body,
  Container,
  Heading,
  Text,
  Hr,
  Preview,
} from "@react-email/components";

interface Props {
  jobTitle: string;
  companyName: string;
}

export default function JobSubmissionEmail({ jobTitle, companyName }: Props) {
  return (
    <Html>
      <Head />
      <Preview>Your listing is under review — RoboJobs</Preview>
      <Body style={body}>
        <Container style={container}>
          <Heading style={h1}>Thanks for submitting to RoboJobs!</Heading>
          <Text style={text}>
            We received your listing for <strong>{jobTitle}</strong> at{" "}
            <strong>{companyName}</strong>.
          </Text>
          <Text style={text}>
            Our team will review it within 24 hours. Once approved, it goes live
            and is visible to robotics engineers worldwide.
          </Text>
          <Hr style={hr} />
          <Text style={footer}>Questions? Reply to this email.</Text>
        </Container>
      </Body>
    </Html>
  );
}

const body = { backgroundColor: "#f4f4f5", fontFamily: "sans-serif" };
const container = {
  margin: "40px auto",
  padding: "24px",
  backgroundColor: "#ffffff",
  borderRadius: "8px",
  maxWidth: "520px",
};
const h1 = { fontSize: "22px", fontWeight: "700", color: "#09090b" };
const text = { fontSize: "15px", color: "#52525b", lineHeight: "1.6" };
const hr = { borderColor: "#e4e4e7", margin: "24px 0" };
const footer = { fontSize: "13px", color: "#a1a1aa" };
