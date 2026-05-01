import { NextRequest, NextResponse } from 'next/server'
import dbConnect from '@/lib/mongodb'
import Post from '@/models/Post'
import { sendEmail } from '@/lib/email'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    await dbConnect()
    
    const post = await Post.findById(id)
    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    }

    // Clean category string (remove emojis and trim)
    const cleanCategory = post.category.replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE0F}]/gu, '').trim()
    const mappedDept = cleanCategory || 'General'

    // Update the post using findByIdAndUpdate to bypass cached strict validation
    const updatedPost = await Post.findByIdAndUpdate(
      id,
      { $set: { status: 'Sent', department: mappedDept } },
      { new: true, runValidators: false }
    )

    if (!updatedPost) {
      return NextResponse.json({ error: 'Post not found during update' }, { status: 404 })
    }

    // Try to get email body parameters
    const bodyText = await request.text()
    let emailParams = { to: '', subject: '', body: '' }
    if (bodyText) {
      try {
        emailParams = JSON.parse(bodyText)
      } catch (e) {}
    }

    // Use dynamic params or fallback to mock
    await sendEmail({
      to: emailParams.to || `${mappedDept.toLowerCase().replace(/\s+/g, '.')}@gov.in`,
      subject: emailParams.subject || `URGENT COMPLAINT: ${post.title}`,
      html: emailParams.body || `Complaint Details: ${post.description}`
    })

    return NextResponse.json({ 
      message: 'Complaint forwarded successfully', 
      post: updatedPost 
    })
  } catch (error: any) {
    console.error('Error forwarding post:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
